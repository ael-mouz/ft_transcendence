import asyncio
import random
from unittest import mock

from django.test import AsyncClient, SimpleTestCase
from rest_framework_simplejwt.tokens import AccessToken

from authentication.models import User
from authentication.tests import create_user
from dashboards.models import Friendship, Notification
from dashboards.utils import get_total_games

from .engine import registry
from .engine.computer import LEVELS, Computer
from .engine.pong import LEFT, RIGHT, STEPS_PER_SECOND, Pong
from .models import Match, MatchPlayer
from .records import add_experience
from .tests import GameTestCase, real_sleep


class PongTest(SimpleTestCase):
    def setUp(self):
        self.game = Pong(0.1)
        self.game.start()
        self.game.take_events()

    def put_ball(self, x, z, velocity_x, velocity_z):
        self.game.x, self.game.z = x, z
        self.game.velocity_x, self.game.velocity_z = velocity_x, velocity_z

    def events(self):
        return [event["type"] for event in self.game.take_events()]

    def test_paddles_move_at_a_legal_speed_and_stay_on_the_table(self):
        self.put_ball(0, 0, 0, 0)
        self.game.control(1, {"action": "paddle_move", "speed": 50})
        self.game.control(2, {"action": "paddle_move", "speed": -50})
        self.game.step()
        self.assertEqual(self.game.paddles, {RIGHT: 0.1, LEFT: -0.1})
        for _ in range(100):
            self.game.step()
        self.assertEqual(self.game.paddles, {RIGHT: 2, LEFT: -2})

    def test_both_paddles_send_the_ball_back(self):
        for side, seat in ((RIGHT, 1), (LEFT, 2)):
            self.put_ball(side * 4.55, 0, side * 0.1, 0)
            self.game.step()
            self.assertLess(self.game.velocity_x * side, 0)
            self.assertEqual(self.game.players[seat].hits, 1)
            self.assertEqual(self.events(), ["hit"])

    def test_a_late_paddle_does_not_save_the_point(self):
        self.put_ball(4.75, 0.55, 0.1, 0)
        for _ in range(5):
            self.game.step()
        self.assertEqual(self.game.scores, {1: 0, 2: 1})

    def test_the_ball_stays_between_the_walls(self):
        self.put_ball(0, 0, 0, 0.15)
        for _ in range(500):
            self.game.step()
            self.assertLess(abs(self.game.z), 2.8)
        self.assertEqual(set(self.events()), {"wall"})

    def test_a_point_is_followed_by_a_serve_after_a_moment(self):
        self.put_ball(4.95, 2, 0.1, 0)
        self.game.step()
        self.assertEqual(self.events(), ["score", "serve"])
        for _ in range(STEPS_PER_SECOND):
            self.game.step()
            self.assertEqual(self.game.x, 0)
        self.game.step()
        self.assertNotEqual(self.game.x, 0)

    def test_seven_points_win_and_are_summed_up(self):
        for _ in range(7):
            self.game.steps_to_serve = 0
            self.put_ball(-4.95, 2, -0.1, 0)
            self.game.step()
        self.assertEqual(self.game.winner, 1)
        summary = self.game.summary()
        self.assertEqual([point["seat"] for point in summary["points"]], [1] * 7)
        self.assertEqual(summary["top_ball_speed"], 6)

    def test_each_point_and_player_is_described(self):
        self.game.steps_to_serve = 0
        # Seat 1 hits with the left end of the paddle, then the ball passes seat 2 on their right.
        self.put_ball(4.55, 0.45, 0.1, 0)
        for _ in range(3):
            self.game.step()
        self.put_ball(-4.95, 2.2, -0.1, 0)
        self.game.step()
        point = self.game.summary()["points"][0]
        self.assertEqual((point["seat"], point["hits"], point["last_hit"]), (1, 1, 1))
        self.assertEqual(point["z"], 2.2)
        self.assertEqual(self.game.player_summary(1)["hit_zones"], [1, 0, 0, 0, 0])
        self.assertEqual(self.game.player_summary(2)["conceded_zones"], [0, 0, 0, 0, 1])

    def test_giving_up_makes_the_other_player_win(self):
        for seat, winner in ((1, 2), (2, 1)):
            game = Pong()
            game.forfeit(seat)
            self.assertEqual((game.winner, game.scores[winner]), (winner, 7))

    def test_the_computer_returns_the_ball_from_both_sides(self):
        random.seed(42)
        self.addCleanup(random.seed)
        for seat in (1, 2):
            points = {1: 0, 2: 0}
            for _ in range(10):
                game = Pong(LEVELS["hard"]["ball_speed"])
                game.start()
                computer = Computer(seat, "hard")
                for _ in range(60 * STEPS_PER_SECOND):
                    computer.play(game)
                    game.step()
                points = {key: points[key] + game.scores[key] for key in points}
            # The other paddle never moves.
            self.assertGreater(points[seat], 2 * points[3 - seat])


class MatchApiTest(GameTestCase):
    def setUp(self):
        super().setUp()
        self.alice, self.bob, self.eve = map(create_user, ("alice", "bob", "eve"))
        self.api = AsyncClient()

    async def call(self, user, method, path="", expected=200, **data):
        response = await getattr(self.api, method)(
            f"/api/matches{path}",
            data or None,
            content_type="application/json",
            headers={"authorization": f"Bearer {AccessToken.for_user(user)}"},
        )
        self.assertEqual(response.status_code, expected, response.content)
        return response.json() if response.content else None

    async def wait_for_status(self, user, match_id, *statuses):
        for _ in range(3000):
            match = await self.call(user, "get", f"/{match_id}")
            if match["status"] in statuses:
                return match
            await real_sleep(0.005)
        self.fail(f"The match is still {match['status']}")

    async def test_a_match_against_the_computer_without_a_websocket(self):
        match = await self.call(self.alice, "post", expected=201, mode="computer", level="hard")
        self.assertEqual(match["status"], "waiting")
        self.assertEqual([p["is_computer"] for p in match["players"]], [False, True])
        path = f"/{match['id']}"
        moved = await self.call(
            self.alice, "post", f"{path}/control", action="move", direction="up"
        )
        self.assertEqual(moved["status"], "starting")
        done = await self.wait_for_status(self.alice, match["id"], "finished")
        self.assertIn(done["winner"], (1, 2))
        record = await self.call(self.bob, "get", f"/records/{done['record_id']}")
        self.assertEqual(record["mode"], "computer")
        self.assertEqual(record["players"][0]["username"], "alice")
        self.assertEqual(max(player["score"] for player in record["players"]), 7)
        self.assertEqual(
            len(record["summary"]["points"]), sum(p["score"] for p in record["players"])
        )
        self.assertEqual((record["level"], record["ended_by"]), ("hard", "score"))
        self.assertEqual(record["ball_speed"], 11.03)
        self.assertIsNone(record["players"][0]["experience_gained"])
        # Practice changes neither the statistics nor the rank.
        await self.alice.arefresh_from_db()
        self.assertEqual((self.alice.score, self.alice.rank), (0, 0))
        self.assertEqual(await asyncio.to_thread(get_total_games, self.alice), 0)

    async def test_two_programs_play_each_other(self):
        first = await self.call(self.alice, "post", expected=201, mode="online")
        second = await self.call(self.bob, "post", expected=201, mode="online")
        self.assertEqual(first["id"], second["id"])
        done = await self.wait_for_status(self.bob, first["id"], "finished")
        match = await Match.objects.aget(match_id=done["record_id"])
        self.assertEqual((match.user_one_id, match.user_two_id), (self.alice.id, self.bob.id))
        winner = await MatchPlayer.objects.aget(match=match, is_winner=True)
        self.assertEqual(winner.experience_gained, winner.score * 2 + winner.hits * 5)
        self.assertGreater(winner.level_after, 1)

    async def test_only_players_control_a_match(self):
        match = await self.call(self.alice, "post", expected=201, mode="computer")
        path = f"/{match['id']}"
        await self.call(self.eve, "post", f"{path}/control", 404, action="stop")
        await self.call(self.eve, "delete", path, 404)
        await self.call(self.alice, "post", f"{path}/control", 400, action="move")
        await self.call(self.alice, "post", f"{path}/control", 409, action="resume")
        # A new practice match replaces the one before.
        match = await self.call(self.alice, "post", expected=201, mode="computer")
        path = f"/{match['id']}"
        await self.call(self.alice, "delete", path, 204)
        await self.call(self.alice, "get", path, 404)

    async def test_leaving_an_online_match_gives_it_away(self):
        match = await self.call(self.alice, "post", expected=201, mode="online")
        await self.call(self.bob, "post", expected=201, mode="online")
        await self.call(self.alice, "delete", f"/{match['id']}", 204)
        done = await self.wait_for_status(self.bob, match["id"], "finished")
        self.assertEqual(done["winner"], 2)
        record = await Match.objects.aget(match_id=done["record_id"])
        self.assertEqual(record.ended_by, "forfeit")

    async def test_a_private_match_is_for_the_invited_friend(self):
        await self.call(self.alice, "post", expected=403, mode="private", opponent="bob")
        await Friendship.objects.acreate(
            user_from=self.alice, user_to=self.bob, is_accepted=True
        )
        match = await self.call(
            self.alice, "post", expected=201, mode="private", opponent="bob"
        )
        notification = await Notification.objects.aget(user=self.bob)
        self.assertIn(match["id"], notification.link)
        await self.call(self.eve, "post", f"/{match['id']}/join", 404)
        joined = await self.call(self.bob, "post", f"/{match['id']}/join")
        self.assertEqual(joined["status"], "starting")

    async def test_a_full_server_starts_no_more_practice(self):
        with mock.patch.object(registry, "MATCH_LIMIT", 1):
            await self.call(self.alice, "post", expected=201, mode="computer")
            await self.call(self.bob, "post", expected=503, mode="computer")
            await self.call(self.alice, "post", expected=201, mode="computer")
            await self.call(self.bob, "post", expected=201, mode="online")

    # A slower game, so that it is still running when they pause it.
    @mock.patch("game.engine.live.Pace.wait", lambda pace, seconds: real_sleep(0.002))
    async def test_two_friends_share_a_keyboard(self):
        match = await self.call(
            self.alice, "post", expected=201, mode="local", names=["Ann", "Ben"]
        )
        socket = await self.open(self.alice, f"match/{match['id']}/")
        opponents = await self.wait_for(socket, "opponents")
        self.assertEqual(
            (opponents["user1_username"], opponents["user2_username"]), ("Ann", "Ben")
        )
        for seat, speed in ((1, 0.1), (2, -0.1)):
            await socket.send_json_to(
                {"action": "paddle_move", "seat": seat, "speed": speed}
            )
        while not all((update := await self.wait_for(socket, "update"))["paddles"]):
            pass
        self.assertLess(update["paddles"][0], 0)
        self.assertGreater(update["paddles"][1], 0)
        await socket.send_json_to({"action": "pause"})
        await self.wait_for(socket, "pause")
        paused = await self.call(self.alice, "get", f"/{match['id']}")
        self.assertEqual(paused["status"], "paused")
        await socket.send_json_to({"action": "resume"})
        end = await self.wait_for(socket, "end_game")
        self.assertIn(end["winner_seat"], (1, 2))
        self.assertIsNone(end["record_id"])
        self.assertEqual(await Match.objects.acount(), 0)
        await socket.disconnect()

    async def test_leaving_the_page_ends_practice(self):
        match = await self.call(self.alice, "post", expected=201, mode="computer")
        intruder = await self.open(self.eve, f"match/{match['id']}/")
        await self.wait_for(intruder, "error")
        socket = await self.open(self.alice, f"match/{match['id']}/")
        await self.wait_for(socket, "update")
        await socket.disconnect()
        for _ in range(100):
            if not registry.matches:
                break
            await real_sleep(0.01)
        self.assertEqual(registry.matches, {})


class ExperienceTest(GameTestCase):
    def test_level_only_grows_with_experience(self):
        user = create_user("player")
        for level in (1.14, 1.28):
            add_experience(user.id, 7, 0)
            self.assertEqual(User.objects.get(id=user.id).level, level)
