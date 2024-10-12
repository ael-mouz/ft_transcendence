from django.urls import path

from .views import HistoryView, LeaderboardView, MatchView, PlayerView

urlpatterns = [
    path("trails/me", PlayerView.as_view(), name="trails-me"),
    path("trails/me/matches", HistoryView.as_view(), name="trails-my-matches"),
    path("trails/players/<str:username>", PlayerView.as_view(), name="trails-player"),
    path("trails/players/<str:username>/matches", HistoryView.as_view(), name="trails-matches"),
    path("trails/leaderboard", LeaderboardView.as_view(), name="trails-leaderboard"),
    path("trails/matches/<int:match_id>", MatchView.as_view(), name="trails-match"),
]
