"""Finds riders for each other: up to four, with ratings that are close.

A player who waits longer accepts a wider range of ratings, so nobody waits forever while somebody
else is there.
"""

import asyncio
import logging
from dataclasses import dataclass
from typing import Any

from game.engine.live import deliver, encode

from .engine.rules import MAX_SEATS, MIN_SEATS

logger = logging.getLogger(__name__)

FIRST_RANGE = 100
RANGE_PER_SECOND = 20
# Two are enough for a match, but more may come in this time.
SECONDS_FOR_MORE = 8


@dataclass
class Waiting:
    user: Any
    connection: Any
    rating: int
    since: float

    def range(self, now):
        return FIRST_RANGE + RANGE_PER_SECOND * (now - self.since)

    def accepts(self, other, now):
        """The one who waited longer decides, so that a newcomer does not hold them up."""
        return abs(self.rating - other.rating) <= max(self.range(now), other.range(now))


def find_group(queue, now):
    """The best group for whoever waits longest and has somebody to play with.

    Returns its members and the seconds until it starts.
    """
    for first in sorted(queue, key=lambda waiting: waiting.since):
        others = [other for other in queue if other is not first and first.accepts(other, now)]
        others.sort(key=lambda other: (abs(other.rating - first.rating), other.since))
        group = [first, *others[: MAX_SEATS - 1]]
        if len(group) == MAX_SEATS:
            return group, 0
        if len(group) >= MIN_SEATS:
            # Counted from when there were two of them.
            second = sorted(member.since for member in group)[1]
            return group, max(0, SECONDS_FOR_MORE - (now - second))
    return [], None


class Matchmaker:
    def __init__(self, on_group):
        self.on_group = on_group
        self.queue = {}
        self.task = None

    @staticmethod
    def now():
        return asyncio.get_running_loop().time()

    def add(self, user, connection, rating):
        """A second page of the same player takes over their place."""
        known = self.queue.get(user.id)
        self.queue[user.id] = Waiting(
            user, connection, rating, known.since if known else self.now()
        )
        if self.task is None or self.task.done():
            self.task = asyncio.ensure_future(self._run())

    def remove(self, connection):
        self.queue = {
            user_id: waiting
            for user_id, waiting in self.queue.items()
            if waiting.connection is not connection
        }

    async def _run(self):
        """Look for groups once a second, as long as somebody waits."""
        while self.queue:
            try:
                await self._look()
            except Exception:
                logger.exception("Matchmaking failed")
            await asyncio.sleep(1)

    async def _look(self):
        now = self.now()
        # There is no `await` between finding a group and taking it out of the queue.
        while True:
            group, seconds = find_group(list(self.queue.values()), now)
            if not group or seconds > 0:
                break
            for member in group:
                del self.queue[member.user.id]
            self.on_group(group)
        found = {member.user.id for member in group}
        for waiting in list(self.queue.values()):
            is_found = waiting.user.id in found
            message = {
                "action": "queue",
                "waited": int(now - waiting.since),
                "waiting": len(self.queue),
                "found": len(found) if is_found else 1,
                "seconds": round(seconds) if is_found else None,
            }
            await deliver(waiting.connection, encode(message))
