"""The computer riders. They see the grid like a player does, and steer with the same turns."""

import random
from collections import deque

from .rules import NAMES

# `sight` is how far ahead they look, and `care` how much room they check before a turn. A `slip` is
# the chance to turn to the wrong side, and a `blunder` the chance to miss a wall right in front of
# them. `restless` is how many steps go by before they think about a turn they don't have to make.
LEVELS = {
    "easy": {
        "sight": 6,
        "care": 0,
        "slip": 0.3,
        "blunder": 0.12,
        "restless": (12, 40),
        "boost": 0,
    },
    "medium": {
        "sight": 10,
        "care": 150,
        "slip": 0.05,
        "blunder": 0.03,
        "restless": (10, 30),
        "boost": 0.01,
    },
    "hard": {
        "sight": 16,
        "care": 700,
        "slip": 0,
        "blunder": 0,
        "restless": (6, 18),
        "boost": 0.03,
    },
}


class Computer:
    def __init__(self, seat, level):
        self.seat = seat
        self.name = level
        self.level = LEVELS[level]
        self.wait = 10
        self.margin = 1

    def play(self, game):
        """Decide on the next step. Checking the room costs the most, so it only happens at a turn."""
        rider = game.riders[self.seat]
        if not rider.is_alive or rider.turns:
            return
        x, y = rider.move
        left, right = (y, -x), (-y, x)
        ahead = self._look(game, rider, rider.move)
        self.wait -= 1
        rider.wants_boost = (
            ahead > 12 and rider.energy > 30 and (rider.wants_boost or self._chance("boost"))
        )
        if ahead == 0 and self._chance("blunder"):
            return
        if ahead <= self.margin:
            self._turn(game, rider, [left, right], must=ahead == 0)
        elif self.wait <= 0:
            target = self._target(game, rider)
            wish = max((left, right), key=lambda move: self._gain(rider, move, target))
            # Only for a good reason, and never into a corner.
            if self._gain(rider, wish, target) > 0 and self._look(game, rider, wish) > 4:
                self._turn(game, rider, [wish], must=False)
            self.wait = random.randint(*self.level["restless"])

    def _chance(self, name):
        return random.random() < self.level[name]

    def _look(self, game, rider, move):
        """Free cells in a direction, as far as this level can see."""
        cell = rider.cell
        for distance in range(self.level["sight"]):
            cell = game.next_cell(cell, move)
            if not game.is_free(cell):
                return distance
        return self.level["sight"]

    def _turn(self, game, rider, options, must):
        """Turn to the side with the most room, or go on when that is better."""
        rooms = {move: self._room(game, rider, move) for move in options}
        best = max(rooms, key=lambda move: (rooms[move], random.random()))
        if len(options) > 1 and self._chance("slip"):
            best = random.choice(options)
        if must or rooms[best] >= self._room(game, rider, rider.move):
            rider.turn(NAMES[best])
        # Players do not always turn at the same distance either.
        self.margin = random.randint(1, 3)

    def _room(self, game, rider, move):
        """How many cells can be reached that way, up to what this level checks."""
        first = game.next_cell(rider.cell, move)
        if not game.is_free(first):
            return 0
        if not self.level["care"]:
            return self._look(game, rider, move)
        seen, queue = {first}, deque([first])
        while queue and len(seen) < self.level["care"]:
            cell = queue.popleft()
            for step in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                neighbour = game.next_cell(cell, step)
                if neighbour not in seen and game.is_free(neighbour):
                    seen.add(neighbour)
                    queue.append(neighbour)
        return len(seen)

    def _target(self, game, rider):
        """The nearest orb, or a few cells in front of the nearest rival."""

        def distance(cell):
            return abs(cell[0] - rider.cell[0]) + abs(cell[1] - rider.cell[1])

        orb = min(game.orbs, key=distance, default=None)
        if orb and distance(orb) < 20:
            return orb
        rival = min(
            (other for other in game.alive() if other is not rider),
            key=lambda other: distance(other.cell),
            default=rider,
        )
        return rival.cell[0] + 6 * rival.move[0], rival.cell[1] + 6 * rival.move[1]

    @staticmethod
    def _gain(rider, move, target):
        """How much closer a turn leads, across the way the rider goes now."""
        return (target[0] - rider.cell[0]) * move[0] + (target[1] - rider.cell[1]) * move[1]
