"""The WebSocket of light trails. What the player wants to play is in its address."""

import random

from channels.db import database_sync_to_async

from game.consumers import PlayerConsumer

from . import lobby, records
from .engine.arenas import ARENAS
from .engine.rules import MAX_SEATS, STYLES
from .invitations import find_friend, invite

FULL = "Too many matches are running. Try again in a minute."


class TrailsConsumer(PlayerConsumer):
    match = None
    room = None

    async def open(self):
        running = lobby.find_running(self.user)
        if running:
            # Whatever they came for, others are waiting for them there.
            self.match = running
            running.connect(self, self.user.id)
            await running.welcome(self.user.id)
        elif "room" in self.params:
            await self.join_room()
        elif self.params.get("mode") == "private":
            self.room = lobby.open_room(self.user, self, **self.options())
            await self.room.tell_members()
        elif self.params.get("mode") in ("computer", "local"):
            await self.practice()
        else:
            rating = await records.get_rating(self.user)
            lobby.matchmaker.add(self.user, self, rating)

    def options(self):
        """The arena and the style, with a good choice for anything unknown."""
        arena, style = self.params.get("arena"), self.params.get("style")
        return {
            "arena": arena if arena in ARENAS else random.choice(list(ARENAS)),
            "style": style if style in STYLES else STYLES[0],
        }

    async def practice(self):
        level, rivals = self.params.get("level"), self.params.get("rivals", "1")
        self.match = lobby.add_practice(
            self.user,
            self,
            self.params["mode"],
            level=level if lobby.is_level(level) else "medium",
            rivals=int(rivals) if rivals in ("1", "2", "3") else 1,
            guest=self.params.get("guest", "").strip()[:30],
            **self.options(),
        )
        if self.match is None:
            await self.refuse(FULL)

    async def join_room(self):
        room = lobby.rooms.get(self.params["room"])
        if room is None or self.user.id not in room.guests:
            await self.refuse("This room is closed or you aren't invited")
        elif not room.join(self.user, self):
            await self.refuse("This room is full")
        else:
            self.room = room
            await room.tell_members()
            if room.is_complete:
                room.start()

    async def disconnect(self, close_code):
        lobby.matchmaker.remove(self)
        if self.match:
            self.match.disconnect(self)
        if self.room:
            room, self.room = self.room, None
            room.leave(self)
            await room.tell_members()

    async def obey(self, message):
        if self.match:
            self.match.control(self.user.id, message)
        elif self.room:
            await self.obey_in_room(self.room, message)

    async def obey_in_room(self, room, message):
        action = message.get("action")
        if room.host_id != self.user.id:
            return
        if action == "start":
            room.start()
        elif action == "invite":
            friend = await database_sync_to_async(find_friend)(
                self.user, str(message.get("username"))
            )
            if friend is None:
                await self.tell(action="notice", text="You can only invite friends")
            elif len(room.members) == MAX_SEATS or not room.can_invite(friend):
                await self.tell(action="notice", text="This player can't be invited again")
            else:
                room.guests.add(friend.id)
                await database_sync_to_async(invite)(self.user, friend, room.id)
                await self.tell(action="invited", username=friend.username)
