from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from authentication.models import User
from game.models import Match

from . import records
from .engine import Trails


class TrailsView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_player(self, username):
        """Without a name, the player who asks."""
        return get_object_or_404(User, username=username) if username else self.request.user


class HistoryFilter(serializers.Serializer):
    before = serializers.IntegerField(required=False, help_text="Only matches before this id")


class PlayerView(TrailsView):
    @extend_schema(
        description="A player's rating, totals and latest matches in light trails.",
        responses={200: OpenApiTypes.OBJECT, 404: OpenApiTypes.OBJECT},
        tags=["Light trails"],
    )
    def get(self, request, username=None):
        return Response(records.get_player(self.get_player(username)))


class HistoryView(TrailsView):
    @extend_schema(
        description="A player's matches in light trails, newest first, 20 at a time.",
        parameters=[HistoryFilter],
        responses={200: OpenApiTypes.OBJECT, 404: OpenApiTypes.OBJECT},
        tags=["Light trails"],
    )
    def get(self, request, username=None):
        options = HistoryFilter(data=request.query_params)
        options.is_valid(raise_exception=True)
        matches = records.get_history(
            self.get_player(username), options.validated_data.get("before")
        )
        return Response({"matches": matches})


class LeaderboardView(TrailsView):
    @extend_schema(
        description="The best 50 players of light trails, and your own place.",
        responses={200: OpenApiTypes.OBJECT},
        tags=["Light trails"],
    )
    def get(self, request):
        return Response(records.get_leaderboard(request.user))


class MatchView(TrailsView):
    @extend_schema(
        description="A finished match: its riders and the story of each round.",
        parameters=[OpenApiParameter("match_id", int, OpenApiParameter.PATH)],
        responses={200: OpenApiTypes.OBJECT, 404: OpenApiTypes.OBJECT},
        tags=["Light trails"],
    )
    def get(self, request, match_id):
        matches = Match.objects.filter(game=Trails.name).prefetch_related("players__user")
        match = get_object_or_404(matches, match_id=match_id)
        return Response(
            {**records.describe_match(match), "rounds": match.summary.get("rounds", [])}
        )
