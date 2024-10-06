from django.conf import settings
from django.db.models import Q

from dashboards.models import Friendship, Notification
from dashboards.notify import push


def are_friends(user_id, other_id):
    return Friendship.objects.filter(
        Q(user_from=user_id, user_to=other_id) | Q(user_from=other_id, user_to=user_id),
        is_accepted=True,
        u_one_is_blocked_u_two=False,
        u_two_is_blocked_u_one=False,
    ).exists()


def invite(user, friend, match_id):
    """Tell a friend that a private match waits for them."""
    notification = Notification.objects.create(
        user=friend,
        title="Game Invite",
        message=f"{user.username} has invited you to a game. Click the link below to join.",
        image_url=user.image_url or user.dft_img,
        link=f"{settings.FRONTEND_HOST}/game/RemoteMatchGame/?room={match_id}",
        is_match_notif=True,
        action_by=user.username,
    )
    push(
        friend,
        notification.notification_id,
        title=notification.title,
        message=f"{user.username} challenged you to a match.",
        link=notification.link,
    )


def announce_tournament_match(user, tournament_id):
    notification = Notification.objects.create(
        user=user,
        title="Game warning!",
        message="Match will start soon",
        image_url=user.image_url or user.dft_img,
        link=f"{settings.FRONTEND_HOST}/game/Tournament/{tournament_id}",
        is_tourn_notif=True,
        action_by="Tournament",
    )
    push(
        user,
        notification.notification_id,
        is_chat_notif=notification.is_chat_notif,
        is_friend_notif=notification.is_friend_notif,
        is_tourn_notif=notification.is_tourn_notif,
        is_match_notif=notification.is_match_notif,
    )
