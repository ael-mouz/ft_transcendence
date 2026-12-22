"""The rules of light trails, one step at a time.

Riders move over a grid, one cell a step, and leave light on every cell. Who runs into a wall or
into light is out of the round. The last rider wins it, and three rounds win the match.
"""

import random
from collections import deque

from .arenas import ARENAS, HEIGHT, WIDTH

MOVES = {"up": (0, -1), "right": (1, 0), "down": (0, 1), "left": (-1, 0)}
DIRECTIONS = list(MOVES)  # Clockwise.
NAMES = {move: name for name, move in MOVES.items()}

STYLES = ("arcade", "classic")
MIN_SEATS = 2
MAX_SEATS = 4
TARGET_SCORE = 3
# Rounds that nobody wins could go on forever, and so could a round between careful riders.
MAX_ROUNDS = 10
MAX_STEPS = 1800

# Steps a second: slow enough to think at first, and faster the longer a round lasts.
FIRST_SPEED = 11
LAST_SPEED = 18
STEPS_TO_LAST_SPEED = 500

# Two turns ahead are remembered, which makes quick U-turns possible.
MAX_PLANNED_TURNS = 2

FULL_ENERGY = 100
START_ENERGY = 50
BOOST_COST = 4
ENERGY_GAIN = 1
# Riding right beside a rival's light fills the energy faster.
DRAFT_GAIN = 2

ORBS = ("shield", "rush", "slow", "shrink")
FIRST_ORB = 40
ORB_EVERY = 55
MAX_ORBS = 3
RUSH_STEPS = 30
SLOW_STEPS = 35

# Where riders start, and their direction. Two riders face each other across the arena.
STARTS = [((6, 20), "right"), ((57, 19), "left"), ((32, 5), "down"), ((31, 34), "up")]

FREE = 0


class Rider:
    def __init__(self, seat):
        self.seat = seat
        self.has_left = False
        # Over the whole match.
        self.takedowns = 0
        self.steps_survived = 0
        self.distance = 0
        self.boosted = 0
        self.orbs = 0
        self.place(((0, 0), "right"))

    def place(self, start):
        """Get ready for a round."""
        self.cell, direction = start
        self.move = MOVES[direction]
        self.turns = deque()
        self.is_alive = not self.has_left
        self.trail = deque()
        self.energy = START_ENERGY
        self.wants_boost = False
        self.is_boosting = False
        self.has_shield = False
        self.is_phasing = False  # Their shield is breaking through light.
        self.rush_steps = 0
        self.slow_steps = 0

    def turn(self, direction):
        move = MOVES.get(direction)
        last = self.turns[-1] if self.turns else self.move
        if move is None or len(self.turns) == MAX_PLANNED_TURNS:
            return False
        # The same way again, or straight back, is not a turn.
        if move[0] * last[0] + move[1] * last[1]:
            return False
        self.turns.append(move)
        return True


class Trails:
    name = "trails"

    def __init__(self, seats=2, arena="court", style="arcade"):
        self.style = style
        # Classic is the bare game: no orbs, and no rule of the arena.
        self.look = arena
        self.arena = ARENAS[arena if style == "arcade" else "court"]()
        self.riders = {seat: Rider(seat) for seat in range(1, seats + 1)}
        self.scores = dict.fromkeys(self.riders, 0)
        self.left = []  # Who gave up, first to last.
        self.rounds = []
        self.winner = None
        self.is_forfeit = False
        self.step_count = 0
        self.steps_played = 0
        self.seconds_played = 0
        self.round_started_at = 0
        self.events = []
        self.grid = {}
        self.orbs = {}
        self.crashes = []

    # ---- Rounds ----

    @property
    def round_is_over(self):
        return len(self.alive()) <= 1 or self.step_count == MAX_STEPS

    def alive(self):
        return [rider for rider in self.riders.values() if rider.is_alive]

    def start_round(self):
        number = len(self.rounds)
        self.round_started_at = self.seconds_played
        self.step_count = 0
        self.grid = dict.fromkeys(self.arena.towers, -1)
        self.orbs = {}
        self.crashes = []
        self.events = []
        starts = STARTS[: len(self.riders)]
        for index, rider in enumerate(self.riders.values()):
            # Everybody starts from another place each round.
            rider.place(starts[(index + number) % len(starts)])
            if rider.is_alive:
                self._claim(rider)

    def finish_round(self):
        """Count the round. Returns the seat that won it, or None."""
        alive = self.alive()
        winner = alive[0].seat if len(alive) == 1 else None
        if winner:
            self.scores[winner] += 1
        self.rounds.append(
            {
                "winner": winner,
                "seconds": round(self.seconds_played - self.round_started_at, 1),
                "crashes": self.crashes,
            }
        )
        if winner and self.scores[winner] == TARGET_SCORE:
            self.winner = winner
        elif len(self.rounds) == MAX_ROUNDS:
            self.winner = self.placing()[0]
        return winner

    def forfeit(self, seat):
        """A player gave up. When only one is left, they win the match."""
        rider = self.riders[seat]
        if rider.has_left or self.winner:
            return
        rider.has_left = True
        self.left.append(seat)
        if rider.is_alive:
            self._crash(rider, "left")
        staying = [rider.seat for rider in self.riders.values() if not rider.has_left]
        if len(staying) == 1:
            self.winner = staying[0]
            self.is_forfeit = True

    def placing(self):
        """The seats from first to last. Who gave up comes last."""
        staying = [rider for rider in self.riders.values() if not rider.has_left]
        staying.sort(
            key=lambda rider: (
                rider.seat != self.winner,
                -self.scores[rider.seat],
                -rider.steps_survived,
            )
        )
        return [rider.seat for rider in staying] + self.left[::-1]

    # ---- Players ----

    def control(self, seat, message):
        """Apply a player's message. Returns False if it is not a move of this game."""
        rider = self.riders[seat]
        action = message.get("action")
        if action == "turn":
            return rider.is_alive and rider.turn(message.get("direction"))
        if action == "boost":
            rider.wants_boost = bool(message.get("on"))
            return True
        return False

    # ---- One step ----

    def speed(self):
        """Steps a second."""
        part = min(1, self.step_count / STEPS_TO_LAST_SPEED)
        return FIRST_SPEED + (LAST_SPEED - FIRST_SPEED) * part

    def step(self):
        if self.round_is_over:
            return
        self.seconds_played += 1 / self.speed()
        self.step_count += 1
        self.steps_played += 1
        self._burn_edge()
        riders = self.alive()
        cells = {}
        for rider in riders:
            if rider.turns:
                rider.move = rider.turns.popleft()
            cells[rider.seat] = self._cells_this_step(rider)
            rider.steps_survived += 1
        for part in range(max(cells.values(), default=0)):
            self._advance([r for r in riders if r.is_alive and cells[r.seat] > part])
        for rider in riders:
            if rider.is_alive:
                self._update_energy(rider)
        self._place_orb()

    def _cells_this_step(self, rider):
        """One, or two with a boost. Slowed riders move every other step."""
        rider.is_boosting = rider.rush_steps > 0 or (
            rider.wants_boost and rider.energy >= BOOST_COST
        )
        if rider.slow_steps:
            rider.slow_steps -= 1
            if not rider.is_boosting:
                return rider.slow_steps % 2
            return 1
        return 2 if rider.is_boosting else 1

    def _update_energy(self, rider):
        if rider.rush_steps:
            rider.rush_steps -= 1
        elif rider.is_boosting:
            rider.energy -= BOOST_COST
        else:
            gain = ENERGY_GAIN + (DRAFT_GAIN if self._is_drafting(rider) else 0)
            rider.energy = min(FULL_ENERGY, rider.energy + gain)
        if rider.is_boosting:
            rider.boosted += 1
            # Half a boost is no use. It starts again once there is enough for a real one.
            if rider.energy < BOOST_COST:
                rider.wants_boost = False

    def _is_drafting(self, rider):
        (x, y), (dx, dy) = rider.cell, rider.move
        sides = ((x - dy, y + dx), (x + dy, y - dx))
        return any(self.grid.get(cell, FREE) not in (FREE, -1, rider.seat) for cell in sides)

    def next_cell(self, cell, move):
        x, y = cell[0] + move[0], cell[1] + move[1]
        return (x % WIDTH, y) if self.arena.is_joined else (x, y)

    def is_inside(self, cell):
        edge = self.arena.edge(self.step_count)
        return edge <= cell[0] < WIDTH - edge and edge <= cell[1] < HEIGHT - edge

    def is_free(self, cell):
        return cell not in self.grid and self.is_inside(cell)

    def _advance(self, riders):
        targets = {rider.seat: self.next_cell(rider.cell, rider.move) for rider in riders}
        crashes = []
        for rider in riders:
            target = targets[rider.seat]
            owner = self.grid.get(target, FREE)
            # Two riders who enter one cell meet head on.
            rival = next(
                (r.seat for r in riders if r is not rider and targets[r.seat] == target), None
            )
            if not self.is_inside(target) or owner == -1:
                crashes.append((rider, "wall", None))
            elif owner or rival:
                if rider.is_phasing:
                    continue
                if rider.has_shield:
                    rider.has_shield = False
                    rider.is_phasing = True
                    self._happened("shield", rider.seat, target)
                else:
                    crashes.append((rider, "light", owner or rival))
            else:
                rider.is_phasing = False
        for rider, cause, by in crashes:
            self._crash(rider, cause, by)
        for rider in riders:
            if not rider.is_alive:
                continue
            rider.cell = targets[rider.seat]
            rider.distance += 1
            self._claim(rider)
            self._collect_orb(rider)

    def _claim(self, rider):
        # Light that a shield passes through still belongs to the other rider.
        self.grid.setdefault(rider.cell, rider.seat)
        rider.trail.append(rider.cell)
        limit = self.arena.trail_limit(self.step_count)
        if limit and len(rider.trail) > limit:
            self._shorten(rider, limit)

    def _shorten(self, rider, length):
        """Take light away from the far end of a trail."""
        while len(rider.trail) > length:
            cell = rider.trail.popleft()
            if self.grid.get(cell) == rider.seat:
                del self.grid[cell]

    def _crash(self, rider, cause, by=None):
        rider.is_alive = False
        rider.is_boosting = False
        if by and by != rider.seat:
            self.riders[by].takedowns += 1
        self.crashes.append(
            {"seat": rider.seat, "step": self.step_count, "cause": cause, "by": by}
        )
        self._happened("crash", rider.seat, rider.cell, cause=cause, by=by)
        # The light goes out with its rider, which gives the others room.
        self._shorten(rider, 0)

    def _burn_edge(self):
        edge = self.arena.edge(self.step_count)
        if edge == self.arena.edge(self.step_count - 1):
            return
        for rider in self.alive():
            if not self.is_inside(rider.cell):
                self._crash(rider, "fire")
        for cell in [cell for cell in self.orbs if not self.is_inside(cell)]:
            del self.orbs[cell]

    # ---- Orbs ----

    def _place_orb(self):
        if self.style == "classic" or len(self.orbs) == MAX_ORBS:
            return
        if self.step_count < FIRST_ORB or (self.step_count - FIRST_ORB) % ORB_EVERY:
            return
        for _ in range(20):
            cell = (random.randrange(4, WIDTH - 4), random.randrange(4, HEIGHT - 4))
            around = [(cell[0] + x, cell[1] + y) for x in (-1, 0, 1) for y in (-1, 0, 1)]
            if all(self.is_free(place) and place not in self.orbs for place in around):
                self.orbs[cell] = random.choice(ORBS)
                return

    def _collect_orb(self, rider):
        # It is enough to touch it.
        x, y = rider.cell
        cell = next(
            (orb for orb in self.orbs if abs(orb[0] - x) <= 1 and abs(orb[1] - y) <= 1), None
        )
        if cell is None:
            return
        kind = self.orbs.pop(cell)
        rider.orbs += 1
        rivals = [other for other in self.alive() if other is not rider]
        if kind == "shield":
            rider.has_shield = True
        elif kind == "rush":
            rider.rush_steps = RUSH_STEPS
            rider.energy = FULL_ENERGY
        elif kind == "slow":
            for rival in rivals:
                rival.slow_steps = SLOW_STEPS
        elif kind == "shrink":
            for rival in rivals:
                self._shorten(rival, max(1, len(rival.trail) // 2))
        self._happened("orb", rider.seat, cell, orb=kind)

    # ---- What the players see ----

    def _happened(self, kind, seat, cell, **details):
        self.events.append({"type": kind, "seat": seat, "x": cell[0], "y": cell[1], **details})

    def take_events(self):
        events, self.events = self.events, []
        return events

    def update(self):
        """What changes with every step. A trail grows by the cells since the last update."""
        return {
            "step": self.step_count,
            "speed": round(self.speed(), 2),
            "edge": self.arena.edge(self.step_count),
            "orbs": [[*cell, kind] for cell, kind in self.orbs.items()],
            "riders": [self._describe(rider) for rider in self.riders.values()],
        }

    @staticmethod
    def _describe(rider):
        return {
            "seat": rider.seat,
            "x": rider.cell[0],
            "y": rider.cell[1],
            "direction": NAMES[rider.move],
            "length": len(rider.trail),
            "alive": rider.is_alive,
            "energy": rider.energy,
            "boost": rider.is_boosting,
            "shield": rider.has_shield or rider.is_phasing,
            "slow": rider.slow_steps > 0,
        }

    def field(self):
        """What a screen needs once to draw the arena."""
        return {
            "arena": self.look,
            "style": self.style,
            "width": WIDTH,
            "height": HEIGHT,
            "towers": sorted(self.arena.towers),
            "joined": self.arena.is_joined,
            "burns": self.arena.edge(10_000) > 0,
            "target": TARGET_SCORE,
        }

    def snapshot(self):
        """The whole round as it is now, for the start of a round and for players who come back."""
        return {
            **self.update(),
            "trails": {rider.seat: list(rider.trail) for rider in self.riders.values()},
        }

    def summary(self):
        """What is kept about a finished match, next to the scores. It names seats, not people."""
        return {
            "arena": self.look,
            "style": self.style,
            "seconds": round(self.seconds_played, 1),
            "placing": self.placing(),
            "rounds": self.rounds,
            "riders": {
                rider.seat: {
                    "takedowns": rider.takedowns,
                    "distance": rider.distance,
                    "boosted": rider.boosted,
                    "orbs": rider.orbs,
                }
                for rider in self.riders.values()
            },
        }
