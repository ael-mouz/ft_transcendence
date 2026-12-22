from django.db import models

FIRST_RATING = 1000


class TrailsRating(models.Model):
    """How good a player is at light trails. It starts with their first online match.

    The matches themselves are in the tables of the `game` app, with "trails" as their game.
    """

    user = models.OneToOneField(
        "authentication.User", models.CASCADE, primary_key=True, related_name="trails_rating"
    )
    rating = models.IntegerField(default=FIRST_RATING)
    best = models.IntegerField(default=FIRST_RATING)
    played = models.PositiveIntegerField(default=0)
    wins = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "TrailsRatings"
        indexes = [models.Index(fields=("-rating", "user"), name="trails_leaderboard")]
