"""Takes a player's personal data out of the game, or their whole account.

Matches belong to both players. When an account is deleted, the ones against other people stay, with
"Deleted player" in place of the name, so that the results and statistics of the others don't change.
"""

import logging
import secrets
import uuid

from django.contrib.admin.models import LogEntry
from django.contrib.auth.hashers import make_password
from django.contrib.contenttypes.models import ContentType
from django.core.cache import cache
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

from authentication.models import DELETED_EMAIL_DOMAIN, User
from blockchain.models import PlayerSecret
from chat.models import Messages
from dashboards.models import Friendship, Notification
from dashboards.notify import push
from dashboards.utils import update_ranks
from game.engine import registry
from game.models import GameTable, Match, MatchPlayer, Tournaments, UserAchievements
from game.Tournament import tournaments
from party import lobby as party_lobby
from stats.models import RankHistory
from stats.platform import CACHE_KEY as PLATFORM_CACHE_KEY
from trails import lobby as trails_lobby
from trails.models import TrailsRating

logger = logging.getLogger(__name__)

# The tables that point at a player, which delete_account() takes care of. A test fails when a new one
# is missing here: decide there what happens to its rows, then add it.
HANDLED_TABLES = {
    Friendship,
    GameTable,
    LogEntry,
    Match,
    MatchPlayer,
    Messages,
    Notification,
    OutstandingToken,
    PlayerSecret,
    RankHistory,
    Tournaments,
    TrailsRating,
    UserAchievements,
}

NO_PROFILE = {
    "first_name": None,
    "last_name": None,
    "image_url": User.dft_img,
    "location": None,
    "quote": "",
    "intro": "",
}


class StillPlaying(Exception):
    """The player is in a match or tournament that counts for other people too."""


def leave_games(user):
    """End the player's practice and stop looking for an opponent."""

    def leave():
        mine = [match for match in registry.matches.values() if match.seats_of(user.id)]
        cups = [cup for cup in tournaments.values() if user.id in cup.players]
        if cups or any(not match.is_practice and match.status != "waiting" for match in mine):
            raise StillPlaying
        if not trails_lobby.withdraw(user):
            raise StillPlaying
        for match in mine:
            match.leave(user.id)
        party_lobby.withdraw(user.id)

    registry.on_event_loop(leave)


def free_name(make):
    """The first name from make() that nobody has."""
    while True:
        name = make()
        if not User.objects.filter(Q(username=name) | Q(display_name=name)).exists():
            return name


def anonymize(user):
    """Replace what tells others who the player is. They keep their account, friends and results.

    Returns the addresses of the pictures that nobody uses any more.
    """
    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=user.pk)
        name = free_name(lambda: f"Player_{secrets.token_hex(4)}")
        pictures = clear_pictures(user)
        notified = forget_in_notifications(user)
        rename(user, name, **NO_PROFILE)
    clean_up(user, name, [*notified, *get_friend_ids(user)])
    logger.info("Anonymized player %s", user.pk)
    return pictures


def delete_account(user):
    """Returns the addresses of the pictures that nobody uses any more."""
    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=user.pk)
        user_id = user.pk
        friends = get_friend_ids(user)
        pictures = clear_pictures(user)
        notified = forget_in_notifications(user)

        both = Q(user_one=user) | Q(user_two=user)
        Messages.objects.filter(both).delete()
        Friendship.objects.filter(Q(user_from=user) | Q(user_to=user)).delete()
        for table in (
            Notification,
            GameTable,
            UserAchievements,
            RankHistory,
            TrailsRating,
            OutstandingToken,
            # Leaves hashes on the blockchain that lead to nobody.
            PlayerSecret,
        ):
            table.objects.filter(user=user).delete()
        Tournaments.objects.filter(created_by=user).update(created_by=None)
        LogEntry.objects.filter(
            Q(user=user)
            | Q(content_type=ContentType.objects.get_for_model(User), object_id=str(user_id))
        ).delete()

        # Nobody else took part in these.
        others = MatchPlayer.objects.filter(user__isnull=False).exclude(user=user)
        Match.objects.filter(players__user=user, user_one=None, user_two=None).exclude(
            players__in=others
        ).delete()

        name = "Deleted player"
        if MatchPlayer.objects.filter(user=user).exists() or Match.objects.filter(both).exists():
            name = empty_account(user)
        else:
            user.delete()
    clean_up(User(pk=user_id), name, [*notified, *friends], is_deleted=True)
    logger.info("Deleted player %s", user_id)
    return pictures


def empty_account(user):
    """Leave only a number that the matches of other players can point at."""
    numbers = iter([str(user.pk)])
    name = free_name(lambda: f"Deleted player {next(numbers, None) or secrets.token_hex(4)}")
    now = timezone.now()
    user.groups.clear()
    user.user_permissions.clear()
    rename(
        user,
        name,
        **NO_PROFILE,
        email=f"{uuid.uuid4().hex}@{DELETED_EMAIL_DOMAIN}",
        password=make_password(None),
        two_fa_secret_key=None,
        is_2fa_enabled=False,
        failed_checks=0,
        locked_until=None,
        is_active=False,
        is_staff=False,
        is_superuser=False,
        is_local=False,
        is_online=0,
        score=0,
        xp=100,
        level=1,
        rank=0,
        date_joined=now,
        last_login=now,
    )
    return name


def rename(user, name, **fields):
    User.objects.filter(pk=user.pk).update(username=name, display_name=name, **fields)
    MatchPlayer.objects.filter(user=user).update(name=name)


def get_friend_ids(user):
    pairs = Friendship.objects.filter(Q(user_from=user) | Q(user_to=user))
    return {
        player for pair in pairs.values_list("user_from_id", "user_to_id") for player in pair
    } - {user.pk}


def clear_pictures(user):
    """Take the player's pictures off their tournaments. Their own is replaced with the profile."""
    covers = Tournaments.objects.filter(created_by=user).exclude(image_url="")
    pictures = {user.image_url, *covers.values_list("image_url", flat=True)}
    covers.update(image_url="")
    # Anybody can enter the address of somebody else's picture as their own.
    used = {
        *User.objects.filter(image_url__in=pictures - {None})
        .exclude(pk=user.pk)
        .values_list("image_url", flat=True),
        *Tournaments.objects.filter(image_url__in=pictures - {None}).values_list(
            "image_url", flat=True
        ),
    }
    return sorted(pictures - used - {None, "", User.dft_img})


def forget_in_notifications(user):
    """Remove what others were told about the player, with their name, picture and messages."""
    about = Q(action_by=user.username)
    if user.image_url and user.image_url != User.dft_img:
        about |= Q(image_url=user.image_url)
    # Tournament notifications name no player, only "Tournament".
    notifications = Notification.objects.filter(about, is_tourn_notif=False).exclude(user=user)
    notified = set(notifications.values_list("user_id", flat=True))
    notifications.delete()
    return notified


def clean_up(user, name, told, is_deleted=False):
    """What isn't in the database. The change is done by now, so a problem here must not undo it."""
    try:
        registry.on_event_loop(registry.forget_player, user.pk, name, is_deleted)
        cache.delete(PLATFORM_CACHE_KEY)
        if is_deleted:
            update_ranks()
        for user_id in set(told):
            push(User(pk=user_id))
    except Exception:
        logger.exception("Could not tell the others that player %s changed", user.pk)
