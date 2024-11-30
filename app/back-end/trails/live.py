"""One live match: who rides, what they are told, rounds, pauses and absences.

Everything here runs on the server's event loop, so nothing needs a lock.
"""

import asyncio
import logging
import uuid
from dataclasses import dataclass, field
from typing import Any

from django.utils import timezone

from game.engine.live import deliver, encode
from game.rating import tier_of

from . import records
from .engine import Computer, Trails
from .models import FIRST_RATING

logger = logging.getLogger(__name__)

# A rider without a connection goes straight on. After this long they are out of the match.
SECONDS_TO_RETURN = 20
MAX_PAUSE_SECONDS = 600
ROUND_COUNTDOWN = 3
SECONDS_BETWEEN_ROUNDS = 2.5


@dataclass
class Mode:
    """How a match begins and what it counts for."""

    # While the riders are shown to each other.
    intro_seconds: int = 4
    ranked: bool = False
    saved: bool = True


MODES = {
    "online": Mode(ranked=True),
    # Friends choose each other, so it can't move their ratings.
    "private": Mode(),
    "computer": Mode(intro_seconds=1),
    # The name of a guest is typed by the player, so it is not kept.
    "local": Mode(intro_seconds=1, saved=False),
}


@dataclass
class Seat:
    number: int
    name: str
    image: str | None = None
    user: Any = None
    computer: Computer | None = None
    connection: Any = None
    rating: int = FIRST_RATING
    away_since: float | None = None
    pauses: int = 0
    disconnects: int = 0

    @property
    def user_id(self):
        return self.user.id if self.user else None

    def describe(self):
        return {
            "seat": self.number,
            "user_id": self.user_id,
            "name": self.name,
            "image_url": self.image,
            "is_computer": self.computer is not None,
            "rating": self.rating if self.user else None,
            "tier": tier_of(self.rating) if self.user else None,
        }


@dataclass
class LiveMatch:
    mode: str
    arena: str = "court"
    style: str = "arcade"
    level: str | None = None  # Of the computer.
    on_end: Any = None
    id: str = field(default_factory=lambda: uuid.uuid4().hex)
    seats: list = field(default_factory=list)
    status: str = "waiting"
    # "round" while it is played, "between" before and after it.
    phase: str = "intro"
    is_paused: bool = False
    is_stopped: bool = False
    game: Trails | None = None
    started_at: Any = None
    record_id: int | None = None
    task: Any = None

    @property
    def rules(self):
        return MODES[self.mode]

    @property
    def is_practice(self):
        """Only one person takes part."""
        return self.mode in ("computer", "local")

    # ---- Players ----

    def add_seat(self, name, **details):
        seat = Seat(len(self.seats) + 1, name, **details)
        self.seats.append(seat)
        return seat

    def add_user(self, user, connection, rating=FIRST_RATING):
        return self.add_seat(
            user.username, image=user.image_url, user=user, connection=connection, rating=rating
        )

    def seats_of(self, user_id):
        """The seats a user plays: one, or all of them when friends share a keyboard."""
        if self.mode == "local":
            return self.seats if self.seats[0].user_id == user_id else []
        return [seat for seat in self.seats if user_id and seat.user_id == user_id]

    def connect(self, connection, user_id):
        """The newest page of a player replaces the one before."""
        for seat in self.seats_of(user_id):
            seat.connection = connection
            seat.away_since = None

    def disconnect(self, connection):
        for seat in self.seats:
            if seat.connection is connection:
                seat.connection = None
                seat.away_since = self.now()
                seat.disconnects += 1

    @staticmethod
    def now():
        return asyncio.get_running_loop().time()

    def everyone_is_away(self):
        return not any(seat.connection for seat in self.seats)

    # ---- Messages ----

    async def send(self, **message):
        """Tell every player. Friends who share a keyboard share a connection."""
        text = encode(message)
        connections = [seat.connection for seat in self.seats if seat.connection]
        for connection in dict.fromkeys(connections):
            await deliver(connection, text)

    def setup(self, user_id):
        return {
            "action": "setup",
            "match": self.id,
            "mode": self.mode,
            "you": [seat.number for seat in self.seats_of(user_id)],
            "players": [seat.describe() for seat in self.seats],
            "scores": self.game.scores,
            **self.game.field(),
        }

    async def welcome(self, user_id):
        """Bring a player who opened the page again back into the running match."""
        connection = self.seats_of(user_id)[0].connection
        if not connection or self.status != "playing":
            return
        await deliver(connection, encode(self.setup(user_id)))
        if self.phase != "intro":
            await deliver(connection, encode(self._round_message(seconds=0)))
        if self.is_paused:
            await deliver(connection, encode({"action": "pause"}))

    def _round_message(self, seconds):
        return {
            "action": "round",
            "number": len(self.game.rounds) + (self.phase == "round"),
            "seconds": seconds,
            "scores": self.game.scores,
            **self.game.snapshot(),
        }

    # ---- What players can do ----

    def control(self, user_id, message):
        """Apply a message of a player. Returns False when it can't be done now."""
        seats = self.seats_of(user_id)
        if not seats or self.status != "playing":
            return False
        action = message.get("action")
        if action == "leave":
            self.leave(user_id)
            return True
        if action in ("pause", "resume"):
            return self._pause(seats[0], action == "pause")
        seat = next((seat for seat in seats if seat.number == message.get("seat")), seats[0])
        return self.game.control(seat.number, message)

    def _pause(self, seat, is_paused):
        """Only practice can wait. The other riders of a match would have to wait as well."""
        if not self.is_practice or self.is_paused == is_paused:
            return False
        seat.pauses += is_paused
        self.is_paused = is_paused
        return True

    def leave(self, user_id):
        """Give up for good."""
        if self.is_practice:
            self.stop()
        elif self.status == "playing":
            for seat in self.seats_of(user_id):
                self.game.forfeit(seat.number)

    def stop(self):
        """End without a result."""
        self.is_stopped = True

    # ---- The game loop ----

    def launch(self):
        self.game = Trails(len(self.seats), self.arena, self.style)
        self.status = "playing"
        self.task = asyncio.ensure_future(self.run())

    async def run(self):
        try:
            self.started_at = timezone.now()
            for seat in self.seats:
                # A guest on the same keyboard has no account, and no page of their own.
                if seat.connection and seat.user_id:
                    await deliver(seat.connection, encode(self.setup(seat.user_id)))
            await asyncio.sleep(self.rules.intro_seconds)
            while not self._is_over():
                await self._play_round()
            if self.game.winner:
                await self._finish()
        except Exception:
            logger.exception("Light trails match %s stopped", self.id)
        finally:
            self.status = "finished"
            if self.on_end:
                self.on_end(self)

    def _is_over(self):
        """Also takes riders who stay away out of the match."""
        if self.is_stopped or self.game.winner:
            return True
        long_ago = self.now() - SECONDS_TO_RETURN
        away = [seat for seat in self.seats if seat.away_since and seat.away_since < long_ago]
        # Nobody is there to win.
        if away and self.everyone_is_away():
            self.stop()
            return True
        for seat in away:
            self.game.forfeit(seat.number)
        return self.game.winner is not None

    async def _play_round(self):
        game = self.game
        self.phase = "round"
        game.start_round()
        await self.send(**self._round_message(ROUND_COUNTDOWN))
        await asyncio.sleep(ROUND_COUNTDOWN)
        computers = [seat.computer for seat in self.seats if seat.computer]
        next_step = self.now()
        while not game.round_is_over:
            if self.is_paused or (self.is_practice and self.everyone_is_away()):
                await self._wait()
                next_step = self.now()
            if self._is_over():
                return
            for computer in computers:
                computer.play(game)
            game.step()
            await self.send(action="step", **game.update(), events=game.take_events())
            next_step += 1 / game.speed()
            # When the server falls behind, the game slows down instead of jumping.
            next_step = max(next_step, self.now() - 0.1)
            await asyncio.sleep(max(0, next_step - self.now()))
        winner = game.finish_round()
        self.phase = "between"
        await self.send(
            action="round_end",
            winner=winner,
            scores=game.scores,
            crashes=game.crashes,
            is_last=game.winner is not None,
        )
        await asyncio.sleep(SECONDS_BETWEEN_ROUNDS)

    async def _wait(self):
        """Until the player goes on, or comes back."""
        was_paused = self.is_paused
        if was_paused:
            await self.send(action="pause")
        deadline = self.now() + MAX_PAUSE_SECONDS
        while (self.is_paused or self.everyone_is_away()) and not self._is_over():
            if self.now() > deadline:
                self.stop()
            await asyncio.sleep(0.1)
        if was_paused:
            await self.send(action="resume")

    async def _finish(self):
        ratings = {}
        if self.rules.saved:
            self.record_id, ratings = await records.save_match(self)
        await self.send(
            action="end",
            winner=self.game.winner,
            forfeit=self.game.is_forfeit,
            placing=self.game.placing(),
            scores=self.game.scores,
            riders=self.game.summary()["riders"],
            ratings=ratings,
            record_id=self.record_id,
        )
