"""The computer opponent."""

import random

from .pong import MAX_PADDLE_SPEED, PADDLE_X, SIDES, WALL_Z

# `error` is how far from the ball the computer may aim. Its paddle reaches 0.6 to each side, so
# anything above that is a chance to miss. `reaction` is how close the ball gets before it moves.
LEVELS = {
    "easy": {"ball_speed": 0.07, "paddle_speed": 0.05, "error": 1.1, "reaction": 0},
    "medium": {"ball_speed": 0.1, "paddle_speed": 0.08, "error": 0.85, "reaction": 2},
    "hard": {
        "ball_speed": 0.13,
        "paddle_speed": MAX_PADDLE_SPEED,
        "error": 0.7,
        "reaction": 5,
    },
}


def landing_z(x, z, velocity_x, velocity_z):
    """Where the ball reaches the computer's side, on the left, bounces included."""
    steps = (-PADDLE_X + 0.2 - x) / velocity_x
    span = 2 * WALL_Z
    travelled = (z + velocity_z * steps + WALL_Z) % (2 * span)
    return (2 * span - travelled if travelled > span else travelled) - WALL_Z


class Computer:
    def __init__(self, seat, level):
        self.seat = seat
        self.side = SIDES[seat]
        self.name = level
        self.level = LEVELS[level]
        self.approaching = False
        self.miss = 0

    def play(self, game):
        """Choose the paddle's speed for the next step."""
        # The mirrored table, so that the computer always plays from the left.
        x, velocity_x = -self.side * game.x, -self.side * game.velocity_x
        paddle = game.paddles[self.side]
        was_approaching, self.approaching = self.approaching, velocity_x < 0
        if self.approaching and not was_approaching:
            self.miss = random.uniform(-1, 1) * self.level["error"]
        target = paddle
        if not self.approaching:
            target = 0
        elif x < self.level["reaction"]:
            target = landing_z(x, game.z, velocity_x, game.velocity_z) + self.miss
        fastest = self.level["paddle_speed"]
        game.move(self.seat, max(-fastest, min(fastest, target - paddle)))
