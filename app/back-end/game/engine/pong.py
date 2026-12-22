"""The rules of Pong, one step at a time.

The table lies on the x and z axes, with its center at 0. Seat 1 plays the right paddle and seat 2
the left one.
"""

import math
import random

STEPS_PER_SECOND = 60

TABLE_LENGTH = 10
TABLE_WIDTH = 5
GOAL_X = TABLE_LENGTH / 2
WALL_Z = 2.4
BALL_RADIUS = 0.1
PADDLE_X = 4.8
PADDLE_WIDTH = 0.2
PADDLE_DEPTH = 1
PADDLE_LIMIT = TABLE_WIDTH / 2 - PADDLE_DEPTH / 2
MAX_PADDLE_SPEED = 0.1
BALL_ACCELERATION = 1.0005
TARGET_SCORE = 7
SERVE_STEPS = STEPS_PER_SECOND
ZONES = 5

RIGHT, LEFT = 1, -1
SIDES = {1: RIGHT, 2: LEFT}
SEATS = {side: seat for seat, side in SIDES.items()}


def zone_of(z, side, reach):
    """Which fifth of a paddle or a goal z is in, from the player's left hand to their right."""
    part = (reach - z * side) / (2 * reach)
    return max(0, min(ZONES - 1, int(part * ZONES)))


class Seat:
    """What the match remembers about one player."""

    def __init__(self):
        self.hits = 0
        self.top_speed = 0  # Of the balls they sent back.
        self.distance = 0  # That their paddle moved.
        self.hit_zones = [0] * ZONES
        self.conceded_zones = [0] * ZONES


class Pong:
    name = "pong"
    seats = 2
    steps_per_second = STEPS_PER_SECOND

    def __init__(self, ball_speed=0.1):
        self.ball_speed = ball_speed
        self.x = self.z = self.velocity_x = self.velocity_z = 0
        self.paddles = {RIGHT: 0, LEFT: 0}
        self.paddle_speeds = {RIGHT: 0, LEFT: 0}
        self.scores = {1: 0, 2: 0}
        self.players = {1: Seat(), 2: Seat()}
        self.winner = None
        self.is_forfeit = False
        self.events = []
        self.steps_played = 0
        self.steps_to_serve = 0
        self.rally = 0
        self.rally_steps = 0
        self.rally_speed = 0
        self.last_hit = None
        self.points = []

    def start(self):
        self._serve(random.choice((RIGHT, LEFT)), wait=0)

    def control(self, seat, message):
        """Apply a player's message. Returns False if it is not a move of this game."""
        action = message.get("action")
        if action == "paddle_move":
            self.move(seat, float(message.get("speed", 0)))
        elif action == "paddle_stop":
            self.move(seat, 0)
        else:
            return False
        return True

    def move(self, seat, speed):
        """Move the paddle at a legal speed until the next call."""
        self.paddle_speeds[SIDES[seat]] = max(
            -MAX_PADDLE_SPEED, min(MAX_PADDLE_SPEED, speed)
        )

    def step(self):
        if self.winner:
            return
        self.steps_played += 1
        self._move_paddles()
        if self.steps_to_serve:
            self.steps_to_serve -= 1
            return
        self._move_ball()
        for side in (LEFT, RIGHT):
            self._hit_paddle(side)
        self._hit_wall()
        if abs(self.x) > GOAL_X:
            self._score(LEFT if self.x > 0 else RIGHT)

    def forfeit(self, seat):
        """A player gave up, so the other one wins."""
        winner = 3 - seat
        self.scores[winner] = TARGET_SCORE
        self.winner = winner
        self.is_forfeit = True

    def take_events(self):
        events, self.events = self.events, []
        return events

    def velocity(self):
        """What the ball does now. It lies still until it is served."""
        if self.steps_to_serve:
            return 0, 0
        return round(self.velocity_x, 5), round(self.velocity_z, 5)

    def update(self):
        """What changes all the time, for the players' screens."""
        velocity_x, velocity_z = self.velocity()
        return {
            "ball_position_x": round(self.x, 4),
            "ball_position_z": round(self.z, 4),
            "ball_velocity_x": velocity_x,
            "ball_velocity_z": velocity_z,
            "paddles": [round(self.paddles[LEFT], 4), round(self.paddles[RIGHT], 4)],
        }

    def state(self):
        """Everything a program needs to draw or play the match."""
        velocity_x, velocity_z = self.velocity()
        return {
            "table": {"length": TABLE_LENGTH, "width": TABLE_WIDTH},
            "ball": {
                "x": round(self.x, 4),
                "z": round(self.z, 4),
                "velocity_x": velocity_x,
                "velocity_z": velocity_z,
                "radius": BALL_RADIUS,
            },
            "paddles": [
                {
                    "seat": SEATS[side],
                    "x": side * PADDLE_X,
                    "z": round(self.paddles[side], 4),
                    "length": PADDLE_DEPTH,
                }
                for side in (LEFT, RIGHT)
            ],
        }

    def summary(self):
        """What is kept about a finished match, next to the scores."""
        return {
            "seconds": self._seconds(self.steps_played),
            # In hits. A match that was given up can end during its longest one.
            "longest_rally": max([self.rally, *(point["hits"] for point in self.points)]),
            "top_ball_speed": self._speed(
                max([self.rally_speed, *(point["top_speed"] for point in self.points)])
            ),
            "points": [
                {**point, "top_speed": self._speed(point["top_speed"])}
                for point in self.points
            ],
        }

    def player_summary(self, seat):
        """What is kept about one player. Zones go from their left hand to their right."""
        player = self.players[seat]
        return {
            "hits": player.hits,
            "top_ball_speed": self._speed(player.top_speed),
            "paddle_distance": round(player.distance, 1),
            "hit_zones": player.hit_zones,
            "conceded_zones": player.conceded_zones,
        }

    def serve_speed(self):
        # It moves this much along both axes.
        return self._speed(math.hypot(self.ball_speed, self.ball_speed))

    @staticmethod
    def _seconds(steps):
        return round(steps / STEPS_PER_SECOND, 1)

    @staticmethod
    def _speed(speed):
        """In table units a second. The table is 10 long and 5 wide."""
        return round(speed * STEPS_PER_SECOND, 2)

    def _serve(self, side, wait=SERVE_STEPS):
        self.x, self.z = 0, random.uniform(-2.2, 2.2)
        self.velocity_x = side * self.ball_speed
        self.velocity_z = random.choice((-1, 1)) * self.ball_speed
        self.paddles = {RIGHT: 0, LEFT: 0}
        self.rally = 0
        self.rally_steps = 0
        self.rally_speed = 0
        self.last_hit = None
        self.steps_to_serve = wait
        self.events.append({"type": "serve"})

    def _move_ball(self):
        self.x += self.velocity_x
        self.z += self.velocity_z
        self.velocity_x *= BALL_ACCELERATION
        self.velocity_z *= BALL_ACCELERATION
        self.rally_steps += 1
        self.rally_speed = max(self.rally_speed, self._ball_speed_now())

    def _ball_speed_now(self):
        return math.hypot(self.velocity_x, self.velocity_z)

    def _hit_paddle(self, side):
        face = PADDLE_X - PADDLE_WIDTH / 2
        distance = self.z - self.paddles[side]
        if (
            self.x * side + BALL_RADIUS < face
            or abs(distance) > PADDLE_DEPTH / 2 + BALL_RADIUS
        ):
            return
        if self.x * side > face and abs(distance) > PADDLE_DEPTH / 2:
            # Too late: it only touches the end of the paddle, and goes on to the goal.
            direction = math.copysign(1, distance)
            self.z = self.paddles[side] + direction * (
                PADDLE_DEPTH / 2 + BALL_RADIUS + self.ball_speed
            )
            self.velocity_z = direction * abs(self.velocity_z)
        else:
            self.x = side * (face - BALL_RADIUS)
            self.velocity_x = -side * abs(self.velocity_x)
        seat = SEATS[side]
        player = self.players[seat]
        player.hits += 1
        player.top_speed = max(player.top_speed, self._ball_speed_now())
        player.hit_zones[zone_of(distance, side, PADDLE_DEPTH / 2 + BALL_RADIUS)] += 1
        self.last_hit = seat
        self.rally += 1
        self._happened("hit", seat=seat, rally=self.rally)

    def _hit_wall(self):
        # Always send the ball back inside, so it cannot get stuck in a wall.
        if abs(self.z) >= WALL_Z and self.z * self.velocity_z > 0:
            self.velocity_z = -self.velocity_z
            self._happened("wall")

    def _move_paddles(self):
        for side, speed in self.paddle_speeds.items():
            before = self.paddles[side]
            self.paddles[side] = max(-PADDLE_LIMIT, min(PADDLE_LIMIT, before + speed))
            self.players[SEATS[side]].distance += abs(self.paddles[side] - before)

    def _score(self, side):
        seat = SEATS[side]
        self.scores[seat] += 1
        self.players[3 - seat].conceded_zones[zone_of(self.z, -side, TABLE_WIDTH / 2)] += 1
        self.points.append(
            {
                "seat": seat,
                "seconds": self._seconds(self.steps_played),
                "rally_seconds": self._seconds(self.rally_steps),
                "hits": self.rally,
                "top_speed": self.rally_speed,
                "z": round(self.z, 2),
                "last_hit": self.last_hit,
            }
        )
        self._happened("score", seat=seat)
        if self.scores[seat] == TARGET_SCORE:
            self.winner = seat
        else:
            self._serve(side)

    def _happened(self, kind, **details):
        self.events.append(
            {"type": kind, "x": round(self.x, 3), "z": round(self.z, 3), **details}
        )
