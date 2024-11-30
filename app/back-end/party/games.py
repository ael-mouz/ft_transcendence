"""The matches a party can start together, and how each game takes them in.

Every function here opens a match that only these players can join, and returns the address of its
page. The page of each player then connects to the match by itself.
"""

from game import records
from game.engine import registry
from trails import lobby as trails

# How many can start each mode together. Alone, a player goes to the page of any mode by themselves.
MODES = {"duel": 2, "four": 4, "hockey": 2, "trails": 4, "computer": 1, "local": 1}


def available():
    """Four-player matches come with the `add_party` of the match registry."""
    return [mode for mode in MODES if mode != "four" or hasattr(registry, "add_party")]


async def open_match(users, mode, style, arena):
    """Returns None when the server is full."""
    if mode == "trails":
        return f"/game/trails/play?room={trails.open_party_room(users, arena, style).id}"
    ball_speed = await records.get_ball_speed(users[0])
    if mode == "duel":
        match = registry.add_private(*users, ball_speed, arena=arena, style=style)
        return f"/game/RemoteMatchGame?room={match.id}"
    if mode == "hockey":
        match = registry.add_private(*users, ball_speed, "hockey", arena, style)
        return f"/game/hockey?room={match.id}"
    if mode == "four" and mode in available():
        match = registry.add_party(users, ball_speed=ball_speed, arena=arena, style=style)
        return match and f"/game/four?room={match.id}"
    return None
