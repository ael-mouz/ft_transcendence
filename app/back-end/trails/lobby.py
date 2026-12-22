"""The live matches of light trails, and the rooms where friends meet."""

import asyncio
import random

from game.engine.live import deliver, encode
from game.engine.registry import MATCH_LIMIT
from game.engine.registry import matches as pong_matches

from .engine import LEVELS, Computer
from .engine.arenas import ARENAS
from .engine.rules import MAX_SEATS, MIN_SEATS
from .live import LiveMatch
from .matchmaking import Matchmaker

MAX_INVITATIONS = 12
# A party starts without whoever didn't open the page in this time.
SECONDS_FOR_PARTY = 15
COMPUTER_NAMES = ("Volt", "Neon", "Pulse")

matches = {}
rooms = {}


def _forget(match):
    matches.pop(match.id, None)


def _start(match):
    matches[match.id] = match
    match.on_end = _forget
    match.launch()
    return match


def find_running(user):
    """The match against other people that a player still has a place in."""
    for match in matches.values():
        if not match.is_practice and match.status == "playing":
            for seat in match.seats_of(user.id):
                if not match.game.riders[seat.number].has_left:
                    return match
    return None


def withdraw(user):
    """Take a player out of everything but a match against others.

    Returns False when they are in one.
    """
    if find_running(user):
        return False
    for match in list(matches.values()):
        if match.is_practice and match.seats_of(user.id):
            match.stop()
    matchmaker.queue.pop(user.id, None)
    for room in list(rooms.values()):
        if user.id in room.members:
            room.leave(room.members[user.id][1])
    return True


# ---- Online ----


def _start_online(group):
    match = LiveMatch("online", arena=random.choice(list(ARENAS)))
    # The first seat is no reward for waiting.
    for member in random.sample(group, len(group)):
        match.add_user(member.user, member.connection, member.rating)
        member.connection.match = match
    _start(match)


matchmaker = Matchmaker(_start_online)


# ---- Practice ----


def add_practice(user, connection, mode, *, arena, style, level="medium", rivals=1, guest=""):
    """Against computers, or two people at one keyboard. Everyone has one at a time.

    Returns None when the server is full.
    """
    for match in list(matches.values()):
        if match.is_practice and match.seats_of(user.id):
            match.stop()
            _forget(match)
    if len(matches) + sum(m.status != "waiting" for m in pong_matches.values()) >= MATCH_LIMIT:
        return None
    match = LiveMatch(mode, arena, style, level if mode == "computer" else None)
    match.add_user(user, connection)
    if mode == "computer":
        for name in COMPUTER_NAMES[:rivals]:
            match.add_seat(name, computer=Computer(len(match.seats) + 1, level))
    else:
        match.add_seat(guest or "Guest", connection=connection)
    return _start(match)


def is_level(level):
    return level in LEVELS


# ---- Rooms ----


class Room:
    """Where friends gather before a private match. The first of them is the host."""

    def __init__(self, host, arena, style):
        self.match = LiveMatch("private", arena, style)
        self.id = self.match.id
        self.guests = {host.id}
        self.members = {}
        self.expected = set()  # Of a party. The match starts once they are all here.

    @property
    def host_id(self):
        return next(iter(self.members), None)

    def join(self, user, connection):
        """Returns False when the room is full."""
        if user.id not in self.members and len(self.members) == MAX_SEATS:
            return False
        self.members[user.id] = (user, connection)
        return True

    def leave(self, connection):
        for user_id, (_, known) in list(self.members.items()):
            if known is connection:
                del self.members[user_id]
        # Somebody of a party who is still on the way must find the room.
        if not self.members and not self.expected:
            rooms.pop(self.id, None)

    @property
    def is_complete(self):
        return bool(self.expected) and self.expected <= self.members.keys()

    def can_invite(self, friend):
        return friend.id not in self.guests and len(self.guests) <= MAX_INVITATIONS

    def start(self):
        """Returns False when a second rider is missing."""
        if len(self.members) < MIN_SEATS:
            return False
        del rooms[self.id]
        for user, connection in self.members.values():
            self.match.add_user(user, connection)
            connection.match, connection.room = self.match, None
        _start(self.match)
        return True

    async def tell_members(self):
        for _, connection in list(self.members.values()):
            message = {
                "action": "room",
                "id": self.id,
                "arena": self.match.arena,
                "style": self.match.style,
                "host": self.host_id,
                "you": connection.user.id,
                "members": [
                    {"id": user.id, "name": user.username, "image_url": user.image_url}
                    for user, _ in self.members.values()
                ],
            }
            await deliver(connection, encode(message))


def open_party_room(users, arena, style):
    """For friends who come from the lobby together. Nobody has to press start."""
    room = Room(users[0], arena or random.choice(list(ARENAS)), style)
    room.guests = room.expected = {user.id for user in users}
    rooms[room.id] = room
    asyncio.get_running_loop().call_later(SECONDS_FOR_PARTY, _start_party, room)
    return room


def _start_party(room):
    """Somebody is missing. Alone, a player can still wait in the room."""
    room.expected = set()
    if room.id in rooms and not room.start() and not room.members:
        del rooms[room.id]


def open_room(user, connection, *, arena, style):
    room = Room(user, arena, style)
    rooms[room.id] = room
    room.join(user, connection)
    return room
