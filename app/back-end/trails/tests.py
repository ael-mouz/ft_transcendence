import asyncio
import random
from types import SimpleNamespace
from unittest import mock

from channels.testing import WebsocketCommunicator
from django.test import SimpleTestCase, TransactionTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from authentication.tests import create_user
from dashboards.models import Friendship, Notification
from dashboards.tests import CHANNEL_LAYERS
from dashboards.utils import get_total_games
from ft_transcendence.asgi import application
from game.models import Match
from game.rating import new_ratings, tier_of

from . import lobby
from .engine import LEVELS, Computer, Trails
from .engine.arenas import ARENAS, HEIGHT, WIDTH
from .engine.rules import FULL_ENERGY, MAX_ROUNDS, MAX_STEPS
from .matchmaking import SECONDS_FOR_MORE, Waiting, find_group
from .models import TrailsRating

real_sleep = asyncio.sleep


async def fast_sleep(delay, *args):
    """Play at high speed: no wait is longer than two milliseconds."""
    await real_sleep(min(delay, 1) / 500, *args)


class RulesTest(SimpleTestCase):
    def start(self, seats=2, arena="court", style="classic"):
        game = Trails(seats, arena, style)
        game.start_round()
        return game

    def put(self, game, seat, cell, direction):
        rider = game.riders[seat]
        game._shorten(rider, 0)
        rider.place((cell, direction))
        game._claim(rider)
        return rider

    def causes(self, game):
        return [(crash["seat"], crash["cause"], crash["by"]) for crash in game.crashes]

    def test_riders_leave_light_and_turn(self):
        game = self.start()
        game.control(1, {"action": "turn", "direction": "up"})
        game.step()
        game.step()
        self.assertEqual(list(game.riders[1].trail), [(6, 20), (6, 19), (6, 18)])

    def test_nobody_can_turn_straight_back_or_plan_too_far(self):
        rider = self.start().riders[1]
        self.assertFalse(rider.turn("left"))
        self.assertFalse(rider.turn("sideways"))
        self.assertTrue(rider.turn("up"))
        self.assertFalse(rider.turn("down"))
        self.assertTrue(rider.turn("left"))
        self.assertFalse(rider.turn("up"))

    def test_the_wall_ends_a_round_and_three_rounds_win(self):
        game = self.start()
        for number in range(1, 4):
            self.put(game, 1, (0, 10), "left")
            game.step()
            self.assertTrue(game.round_is_over)
            self.assertEqual(self.causes(game), [(1, "wall", None)])
            self.assertEqual(game.finish_round(), 2)
            self.assertEqual(game.scores[2], number)
            if number < 3:
                self.assertIsNone(game.winner)
                game.start_round()
        self.assertEqual(game.winner, 2)
        self.assertEqual(game.placing(), [2, 1])

    def test_a_crash_into_light_counts_for_its_owner(self):
        game = self.start()
        rider = self.put(game, 1, (20, 10), "down")
        for _ in range(5):
            game.step()
        self.put(game, 2, (18, 12), "right")
        game.step()
        game.step()
        self.assertEqual(self.causes(game), [(2, "light", 1)])
        self.assertEqual(rider.takedowns, 1)
        # The light of a crashed rider goes out.
        self.assertNotIn(2, game.grid.values())

    def test_nobody_wins_a_head_on_crash(self):
        for distance in (2, 3):
            game = self.start()
            self.put(game, 1, (20, 10), "right")
            self.put(game, 2, (20 + distance, 10), "left")
            game.step()
            game.step()
            self.assertEqual({crash["seat"] for crash in game.crashes}, {1, 2})
            self.assertIsNone(game.finish_round())
            self.assertEqual(game.scores, {1: 0, 2: 0})

    def test_a_boost_doubles_the_speed_until_the_energy_is_gone(self):
        game = self.start()
        rider = self.put(game, 1, (5, 30), "right")
        game.control(1, {"action": "boost", "on": True})
        game.step()
        self.assertEqual(rider.cell, (7, 30))
        for _ in range(20):
            game.step()
        self.assertFalse(rider.is_boosting)
        self.assertGreaterEqual(rider.energy, 0)

    def test_energy_fills_faster_beside_the_light_of_a_rival(self):
        game = self.start()
        rider, rival = self.put(game, 1, (10, 10), "right"), self.put(game, 2, (12, 11), "right")
        for _ in range(5):
            game.step()
        self.assertGreater(rider.energy, rival.energy)

    def test_orbs(self):
        def collect(kind):
            game = self.start(style="arcade")
            game.riders[2].energy = 0
            for _ in range(20):
                game.step()
            rider = game.riders[1]
            game.orbs = {game.next_cell(rider.cell, rider.move): kind}
            game.step()
            self.assertEqual(game.orbs, {})
            self.assertEqual(rider.orbs, 1)
            return game, rider, game.riders[2]

        _, rider, _ = collect("shield")
        self.assertTrue(rider.has_shield)
        game, rider, _ = collect("rush")
        before = rider.cell
        game.step()
        self.assertEqual((rider.cell[0] - before[0], rider.energy), (2, FULL_ENERGY))
        game, _, rival = collect("slow")
        before = rival.distance
        for _ in range(10):
            game.step()
        self.assertEqual(rival.distance - before, 5)
        game, _, rival = collect("shrink")
        self.assertEqual(len(rival.trail), 11)
        self.assertEqual(list(game.grid.values()).count(2), 11)

    def test_a_shield_breaks_through_light_once(self):
        game = self.start()
        self.put(game, 1, (20, 5), "down")
        for _ in range(10):
            game.step()
        rider = self.put(game, 2, (18, 10), "right")
        rider.has_shield = True
        for _ in range(4):
            game.step()
        self.assertTrue(rider.is_alive)
        self.assertFalse(rider.has_shield or rider.is_phasing)
        self.assertEqual(game.grid[(20, 10)], 1)

    def test_orbs_only_appear_in_arcade_matches(self):
        for style, expected in (("arcade", True), ("classic", False)):
            game = self.start(style=style)
            seen = False
            for rider, row in zip(game.riders.values(), (2, 37)):
                self.put(game, rider.seat, (2, row), "right")
            for _ in range(55):
                game.step()
                seen = seen or bool(game.orbs)
            self.assertEqual(seen, expected)

    def test_each_arena_has_its_rule(self):
        game = self.start(arena="skyline", style="arcade")
        tower = next(iter(game.arena.towers))
        self.assertFalse(game.is_free(tower))
        # The towers are the same from both starts.
        self.assertIn((WIDTH - 1 - tower[0], HEIGHT - 1 - tower[1]), game.arena.towers)

        game = self.start(arena="emberforge", style="arcade")
        game.step_count = game.arena.first_burn - 1
        self.put(game, 1, (0, 10), "down")
        game.step()
        self.assertEqual(self.causes(game), [(1, "fire", None)])

        game = self.start(arena="frosthollow", style="arcade")
        self.put(game, 1, (2, 2), "right")
        self.put(game, 2, (2, 30), "right")
        for back in ("left", "right", "left"):
            for _ in range(58):
                game.step()
            for seat in (1, 2):
                game.control(seat, {"action": "turn", "direction": "down"})
                game.control(seat, {"action": "turn", "direction": back})
        rider = game.riders[1]
        self.assertLess(len(rider.trail), rider.distance)

        game = self.start(arena="tidegate", style="arcade")
        rider = self.put(game, 1, (0, 10), "left")
        game.step()
        self.assertEqual(rider.cell, (WIDTH - 1, 10))

        # Classic matches only take the look of an arena.
        self.assertEqual(self.start(arena="skyline").arena.towers, frozenset())

    def test_giving_up(self):
        game = self.start(3)
        game.forfeit(2)
        self.assertIsNone(game.winner)
        game.finish_round()
        game.start_round()
        self.assertFalse(game.riders[2].is_alive)
        game.forfeit(3)
        self.assertEqual((game.winner, game.is_forfeit), (1, True))
        self.assertEqual(game.placing(), [1, 3, 2])

    def test_a_match_always_ends(self):
        game = Trails(2)
        for _ in range(MAX_ROUNDS):
            game.start_round()
            game.step_count = MAX_STEPS
            self.assertTrue(game.round_is_over)
            self.assertIsNone(game.finish_round())
        self.assertIsNotNone(game.winner)

    def test_computers_play_full_matches_in_every_arena(self):
        random.seed(7)
        self.addCleanup(random.seed)
        for arena in ARENAS:
            game = Trails(4, arena)
            levels = [*LEVELS, "medium"]
            computers = [Computer(seat, level) for seat, level in enumerate(levels, start=1)]
            while not game.winner:
                game.start_round()
                while not game.round_is_over:
                    for computer in computers:
                        computer.play(game)
                    game.step()
                game.finish_round()
            self.assertEqual(sorted(game.placing()), [1, 2, 3, 4])
            self.assertEqual(game.placing()[0], game.winner)


class RatingTest(SimpleTestCase):
    def test_equal_players_exchange_the_same_points(self):
        self.assertEqual(new_ratings({1: 1000, 2: 1000}, [2, 1]), {1: 984, 2: 1016})

    def test_a_surprise_moves_more(self):
        expected = new_ratings({1: 1400, 2: 1000}, [1, 2])
        surprise = new_ratings({1: 1400, 2: 1000}, [2, 1])
        self.assertLess(expected[1] - 1400, 5)
        self.assertGreater(surprise[2] - 1000, 25)

    def test_places_count_in_a_match_of_four(self):
        ratings = new_ratings(dict.fromkeys((1, 2, 3, 4), 1000), [3, 1, 4, 2])
        self.assertEqual(sorted(ratings, key=ratings.get, reverse=True), [3, 1, 4, 2])

    def test_tiers(self):
        self.assertEqual(
            [tier_of(rating) for rating in (100, 1000, 1080, 2000)],
            ["bronze", "silver", "gold", "master"],
        )


class MatchmakingTest(SimpleTestCase):
    @staticmethod
    def wait(*players):
        return [
            Waiting(SimpleNamespace(id=number), None, rating, since)
            for number, (rating, since) in enumerate(players)
        ]

    def group(self, queue, now):
        members, seconds = find_group(queue, now)
        return [member.user.id for member in members], seconds

    def test_four_start_at_once(self):
        queue = self.wait((1000, 0), (1010, 1), (990, 1), (1000, 2), (1020, 2))
        self.assertEqual(self.group(queue, 2), ([0, 3, 1, 2], 0))

    def test_two_wait_a_moment_for_more(self):
        queue = self.wait((1000, 0), (1050, 5))
        self.assertEqual(self.group(queue, 6), ([0, 1], SECONDS_FOR_MORE - 1))
        self.assertEqual(self.group(queue, 5 + SECONDS_FOR_MORE), ([0, 1], 0))

    def test_the_range_grows_with_the_wait(self):
        queue = self.wait((1000, 0), (1500, 0))
        self.assertEqual(self.group(queue, 5), ([], None))
        self.assertEqual(self.group(queue, 20)[0], [0, 1])

    def test_others_do_not_wait_for_the_first(self):
        queue = self.wait((2500, 0), (1000, 1), (1000, 1))
        self.assertEqual(self.group(queue, 10), ([1, 2], 0))


@override_settings(CHANNEL_LAYERS=CHANNEL_LAYERS)
class LiveTest(TransactionTestCase):
    def setUp(self):
        self.alice, self.bob, self.carol = map(create_user, ("alice", "bob", "carol"))
        for live in (lobby.matches, lobby.rooms, lobby.matchmaker.queue):
            live.clear()
            self.addCleanup(live.clear)
        for patcher in (
            mock.patch("asyncio.sleep", fast_sleep),
            mock.patch("trails.matchmaking.SECONDS_FOR_MORE", 0),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    async def open(self, user, query=""):
        address = f"/ws/trails/?token={AccessToken.for_user(user)}&{query}"
        socket = WebsocketCommunicator(application, address)
        connected, _ = await socket.connect(timeout=5)
        self.assertTrue(connected)
        return socket

    async def wait_for(self, socket, action):
        while True:
            message = (await socket.receive_json_from(timeout=20))["message"]
            if message["action"] == action:
                return message

    async def until_empty(self):
        for _ in range(500):
            if not lobby.matches:
                return
            await real_sleep(0.02)
        self.fail("A match goes on")

    async def test_an_online_match_changes_the_ratings(self):
        alice, bob = await self.open(self.alice), await self.open(self.bob)
        setup = await self.wait_for(alice, "setup")
        self.assertEqual({p["name"] for p in setup["players"]}, {"alice", "bob"})
        self.assertEqual(setup["mode"], "online")
        await self.wait_for(alice, "step")
        ends = [await self.wait_for(player, "end") for player in (alice, bob)]
        self.assertEqual(ends[0], ends[1])

        match = await Match.objects.aget()
        self.assertEqual((match.game, match.match_id), ("trails", ends[0]["record_id"]))
        # Pong's figures come from these columns.
        self.assertIsNone(match.user_one_id)
        winner = await match.players.select_related("user").aget(is_winner=True)
        rating = await TrailsRating.objects.aget(user=winner.user)
        self.assertEqual((rating.rating, rating.played, rating.wins), (1016, 1, 1))
        self.assertEqual(ends[0]["ratings"][str(winner.seat)], [1000, 1016])
        await self.until_empty()

    async def test_who_leaves_loses_and_cannot_come_back(self):
        alice, bob = await self.open(self.alice), await self.open(self.bob)
        you = (await self.wait_for(bob, "setup"))["you"]
        await self.wait_for(alice, "step")
        await alice.send_json_to({"action": "leave"})
        end = await self.wait_for(bob, "end")
        self.assertEqual((end["winner"], end["forfeit"]), (you[0], True))
        await self.until_empty()

    async def test_a_player_who_reloads_the_page_goes_on(self):
        alice, bob = await self.open(self.alice), await self.open(self.bob)
        setup = await self.wait_for(alice, "setup")
        await self.wait_for(alice, "step")
        await alice.disconnect()
        again = await self.open(self.alice)
        self.assertEqual((await self.wait_for(again, "setup"))["match"], setup["match"])
        self.assertIn("trails", await self.wait_for(again, "round"))
        await self.wait_for(bob, "end")
        await self.wait_for(again, "end")
        await self.until_empty()

    async def test_a_match_that_everyone_left_has_no_result(self):
        alice, bob = await self.open(self.alice), await self.open(self.bob)
        await self.wait_for(alice, "step")
        with mock.patch("trails.live.SECONDS_TO_RETURN", 0.1):
            await asyncio.gather(alice.disconnect(), bob.disconnect())
            await self.until_empty()
        self.assertFalse(await Match.objects.aexists())
        self.assertFalse(await TrailsRating.objects.aexists())

    async def test_leaving_the_queue(self):
        alice = await self.open(self.alice)
        self.assertEqual((await self.wait_for(alice, "queue"))["found"], 1)
        await alice.disconnect()
        self.assertEqual(lobby.matchmaker.queue, {})

    async def test_practice_can_be_paused_and_is_not_ranked(self):
        socket = await self.open(self.alice, "mode=computer&level=easy&rivals=3&arena=skyline")
        setup = await self.wait_for(socket, "setup")
        self.assertEqual((len(setup["players"]), setup["arena"]), (4, "skyline"))
        await self.wait_for(socket, "step")
        await socket.send_json_to({"action": "pause"})
        await self.wait_for(socket, "pause")
        await socket.send_json_to({"action": "resume"})
        await self.wait_for(socket, "resume")
        end = await self.wait_for(socket, "end")
        self.assertEqual(end["ratings"], {})
        match = await Match.objects.aget(match_id=end["record_id"])
        self.assertEqual((match.mode, match.level), ("computer", "easy"))
        self.assertFalse(await TrailsRating.objects.aexists())

    async def test_two_people_share_a_keyboard(self):
        socket = await self.open(self.alice, "mode=local&guest=Zoe&arena=court&style=classic")
        setup = await self.wait_for(socket, "setup")
        self.assertEqual(setup["you"], [1, 2])
        self.assertEqual(setup["players"][1]["name"], "Zoe")
        # One keyboard, one page: a second setup would take the guest's keys away.
        following = (await socket.receive_json_from(timeout=20))["message"]
        self.assertEqual(following["action"], "round")
        await socket.send_json_to({"action": "turn", "direction": "down", "seat": 2})
        end = await self.wait_for(socket, "end")
        self.assertIsNone(end["record_id"])
        self.assertFalse(await Match.objects.aexists())

    async def test_friends_meet_in_a_room(self):
        await Friendship.objects.acreate(
            user_from=self.alice, user_to=self.bob, is_accepted=True
        )
        alice = await self.open(self.alice, "mode=private&arena=tidegate&style=classic")
        room = await self.wait_for(alice, "room")

        stranger = await self.open(self.carol, f"room={room['id']}")
        await self.wait_for(stranger, "error")
        await alice.send_json_to({"action": "invite", "username": "carol"})
        await self.wait_for(alice, "notice")

        await alice.send_json_to({"action": "invite", "username": "bob"})
        await self.wait_for(alice, "invited")
        link = (await Notification.objects.aget(user=self.bob)).link
        self.assertTrue(link.endswith(f"/game/trails/play?room={room['id']}"))
        bob = await self.open(self.bob, link.partition("?")[2])
        self.assertEqual(len((await self.wait_for(alice, "room"))["members"]), 2)

        await bob.send_json_to({"action": "start"})  # Only the host can.
        await alice.send_json_to({"action": "start"})
        setup = await self.wait_for(bob, "setup")
        self.assertEqual((setup["mode"], setup["arena"]), ("private", "tidegate"))
        self.assertEqual(lobby.rooms, {})
        self.assertEqual((await self.wait_for(bob, "end"))["ratings"], {})
        await self.until_empty()

    async def test_a_player_can_be_taken_out_of_everything_but_a_match(self):
        waiting = await self.open(self.carol)
        await self.wait_for(waiting, "queue")
        room = await self.open(self.bob, "mode=private")
        await self.wait_for(room, "room")
        self.assertTrue(lobby.withdraw(self.carol) and lobby.withdraw(self.bob))
        self.assertEqual((lobby.matchmaker.queue, lobby.rooms), ({}, {}))
        alice, bob = await self.open(self.alice), await self.open(self.bob)
        await self.wait_for(alice, "step")
        self.assertFalse(lobby.withdraw(self.alice))
        await self.wait_for(bob, "end")
        await self.until_empty()

    async def test_practice_waits_when_the_server_is_full(self):
        with mock.patch("trails.lobby.MATCH_LIMIT", 0):
            socket = await self.open(self.alice, "mode=computer")
            await self.wait_for(socket, "error")


@override_settings(CHANNEL_LAYERS=CHANNEL_LAYERS)
class ApiTest(APITestCase):
    def setUp(self):
        self.alice, self.bob = create_user("alice"), create_user("bob")
        self.client.force_authenticate(self.alice)

    def add_match(self):
        match = Match.objects.create(
            game="trails",
            mode="online",
            match_start=timezone.now(),
            match_end=timezone.now(),
            seconds_played=60,
            arena="court",
            style="arcade",
            summary={
                "placing": [2, 1],
                "ratings": {"1": [1000, 984]},
                "rounds": [{"winner": 2, "seconds": 9.5, "crashes": []}],
                "riders": {"1": {"takedowns": 2}},
            },
        )
        match.players.create(seat=1, user=self.alice, name="alice", score=1, hits=2)
        match.players.create(seat=2, user=self.bob, name="bob", score=3, is_winner=True)
        return match

    def get(self, path, expected=200):
        response = self.client.get(f"/api/trails/{path}")
        self.assertEqual(response.status_code, expected)
        return response.data

    def test_a_new_player_has_no_rating_yet(self):
        data = self.get("me")
        self.assertIsNone(data["rating"])
        self.assertEqual(data["matches"], [])
        self.assertIsNone(self.get("leaderboard")["me"])

    def test_history_and_totals(self):
        match = self.add_match()
        data = self.get("players/alice")
        self.assertEqual(data["totals"], {"rounds": 1, "takedowns": 2, "seconds": 60})
        alice = data["matches"][0]["players"][0]
        self.assertEqual((alice["place"], alice["rating"]), (2, [1000, 984]))
        self.assertEqual(self.get(f"me/matches?before={match.match_id}"), {"matches": []})
        self.assertEqual(len(self.get(f"matches/{match.match_id}")["rounds"]), 1)
        self.get("players/nobody", 404)
        self.get("matches/999999", 404)

    def test_pong_figures_do_not_count_these_matches(self):
        self.add_match()
        self.assertEqual(get_total_games(self.alice), 0)

    def test_the_leaderboard_is_in_order(self):
        TrailsRating.objects.create(user=self.alice, rating=990)
        TrailsRating.objects.create(user=self.bob, rating=1100)
        TrailsRating.objects.create(user=create_user("gone", is_active=False), rating=1200)
        board = self.get("leaderboard")
        self.assertEqual([p["username"] for p in board["players"]], ["bob", "alice"])
        self.assertEqual((board["me"]["position"], board["me"]["tier"]), (2, "silver"))

    def test_only_players_can_read(self):
        self.client.force_authenticate(None)
        self.get("leaderboard", 401)
