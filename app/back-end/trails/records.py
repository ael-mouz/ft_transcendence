"""What light trails reads from the database and leaves in it."""

import logging

from channels.db import database_sync_to_async
from django.db import transaction
from django.db.models import Q, Sum
from django.utils import timezone

from career.ranks import get_crest
from game.models import Match, MatchPlayer
from game.rating import new_ratings, tier_of

from .engine import Trails
from .models import FIRST_RATING, TrailsRating

logger = logging.getLogger(__name__)

HISTORY_LENGTH = 20
LEADERBOARD_LENGTH = 50


@database_sync_to_async
def get_rating(user):
    return TrailsRating.objects.filter(user=user).values_list("rating", flat=True).first() or (
        FIRST_RATING
    )


@database_sync_to_async
def save_match(live):
    """Keep a finished match and its new ratings.

    Returns the id of the record, or None if it isn't kept, and each seat's rating before and after.
    """
    try:
        with transaction.atomic():
            ratings = _update_ratings(live) if live.rules.ranked else {}
            return _create_record(live, ratings).match_id, ratings
    except Exception:
        logger.exception("Could not save match %s", live.id)
        return None, {}


def _update_ratings(live):
    game = live.game
    seats = {seat.user_id: seat.number for seat in live.seats}
    TrailsRating.objects.bulk_create(
        [TrailsRating(user_id=user_id) for user_id in seats], ignore_conflicts=True
    )
    # Locked in the same order everywhere, so that two matches can't wait for each other.
    rows = list(
        TrailsRating.objects.select_for_update().filter(user__in=seats).order_by("user_id")
    )
    before = {seats[row.user_id]: row.rating for row in rows}
    after = new_ratings(before, game.placing())
    for row in rows:
        seat = seats[row.user_id]
        row.rating = after[seat]
        row.best = max(row.best, row.rating)
        row.played += 1
        row.wins += seat == game.winner
        row.save()
    return {seat: [before[seat], after[seat]] for seat in before}


def _create_record(live, ratings):
    game = live.game
    match = Match.objects.create(
        game=game.name,
        mode=live.mode,
        match_start=live.started_at,
        match_end=timezone.now(),
        summary={**game.summary(), "ratings": ratings},
        ended_by="forfeit" if game.is_forfeit else "score",
        level=live.level,
        arena=live.arena,
        style=live.style,
        seconds_played=round(game.seconds_played, 1),
    )
    MatchPlayer.objects.bulk_create(
        MatchPlayer(
            match=match,
            seat=seat.number,
            user=seat.user,
            name=seat.name,
            is_computer=seat.computer is not None,
            # Rounds won, and riders who crashed into their light.
            score=game.scores[seat.number],
            hits=game.riders[seat.number].takedowns,
            is_winner=seat.number == game.winner,
            pauses=seat.pauses,
            disconnects=seat.disconnects,
            orbs=game.riders[seat.number].orbs,
        )
        for seat in live.seats
    )
    return match


# ---- What the pages show ----


def get_position(rating):
    """The place on the leaderboard."""
    ahead = Q(rating__gt=rating.rating) | Q(rating=rating.rating, user__lt=rating.user_id)
    return TrailsRating.objects.filter(ahead, user__is_active=True).count() + 1


def describe_rating(rating, position):
    user = rating.user
    return {
        "position": position,
        "username": user.username,
        "image_url": user.image_url,
        "rating": rating.rating,
        "tier": tier_of(rating.rating),
        "crest": get_crest("trails", rating.rating),
        "best": rating.best,
        "played": rating.played,
        "wins": rating.wins,
    }


def get_leaderboard(user):
    rows = (
        TrailsRating.objects.filter(user__is_active=True)
        .select_related("user")
        .order_by("-rating", "user")
    )
    mine = rows.filter(user=user).first()
    return {
        "players": [
            describe_rating(row, position)
            for position, row in enumerate(rows[:LEADERBOARD_LENGTH], start=1)
        ],
        "me": describe_rating(mine, get_position(mine)) if mine else None,
    }


def describe_match(match):
    """A saved match. Its players must be loaded."""
    summary = match.summary
    ratings = summary.get("ratings", {})
    placing = summary.get("placing", [])
    return {
        "id": match.match_id,
        "mode": match.mode,
        "level": match.level,
        "date": match.match_start,
        "seconds": match.seconds_played,
        "ended_by": match.ended_by,
        "arena": match.arena,
        "style": match.style,
        "players": [
            {
                "seat": player.seat,
                "name": player.name,
                "username": player.user.username if player.user else None,
                "image_url": player.user.image_url if player.user else None,
                "is_computer": player.is_computer,
                "is_winner": player.is_winner,
                "score": player.score,
                "place": placing.index(player.seat) + 1 if player.seat in placing else None,
                "rating": ratings.get(str(player.seat)),
                **summary.get("riders", {}).get(str(player.seat), {}),
            }
            for player in match.players.all()
        ],
    }


def get_history(user, before=None):
    """The latest matches of a player, or those before one of them."""
    matches = Match.objects.filter(game=Trails.name, players__user=user)
    if before:
        matches = matches.filter(match_id__lt=before)
    matches = matches.prefetch_related("players__user").order_by("-match_id")[:HISTORY_LENGTH]
    return [describe_match(match) for match in matches]


def get_player(user):
    rating = TrailsRating.objects.select_related("user").filter(user=user).first()
    totals = MatchPlayer.objects.filter(user=user, match__game=Trails.name).aggregate(
        rounds=Sum("score", default=0),
        takedowns=Sum("hits", default=0),
        seconds=Sum("match__seconds_played", default=0),
    )
    return {
        "username": user.username,
        "image_url": user.image_url,
        "rating": describe_rating(rating, get_position(rating)) if rating else None,
        "totals": totals,
        "matches": get_history(user),
    }
