"""The arenas. They share their ids and looks with Pong, and each has its own rule on this grid."""

WIDTH = 64
HEIGHT = 40


class Arena:
    """An empty field with a wall around it."""

    id = "court"
    # Whether the left and the right edge lead to each other.
    is_joined = False

    def __init__(self):
        self.towers = frozenset()

    def edge(self, step):
        """How many cells of the border have burned away by this step."""
        return 0

    def trail_limit(self, step):
        """How many cells of light a rider keeps behind them. None keeps all."""
        return None


class Skyline(Arena):
    """Towers stand in the way."""

    id = "skyline"

    def __init__(self):
        super().__init__()
        corners = [(14, 9), (27, 13), (20, 4)]
        self.towers = frozenset(
            cell
            for x, y in corners
            for dx in range(3)
            for dy in range(3)
            # The same towers in all four quarters, so that every start is as good as the others.
            for cell in (
                (x + dx, y + dy),
                (WIDTH - 1 - x - dx, y + dy),
                (x + dx, HEIGHT - 1 - y - dy),
                (WIDTH - 1 - x - dx, HEIGHT - 1 - y - dy),
            )
        )


class Emberforge(Arena):
    """The border burns inward."""

    id = "emberforge"
    first_burn = 150
    burn_every = 45
    deepest = 12

    def edge(self, step):
        if step < self.first_burn:
            return 0
        return min(self.deepest, 1 + (step - self.first_burn) // self.burn_every)


class Frosthollow(Arena):
    """Trails melt from their far end, a little later the longer the round lasts."""

    id = "frosthollow"

    def trail_limit(self, step):
        return 60 + step // 2


class Tidegate(Arena):
    """Who leaves on the left comes back on the right."""

    id = "tidegate"
    is_joined = True


ARENAS = {arena.id: arena for arena in (Arena, Skyline, Emberforge, Frosthollow, Tidegate)}
