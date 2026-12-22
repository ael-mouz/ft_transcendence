"""Light trails, the second game: two to four riders leave a wall of light and must not crash.

- `engine` holds the rules, the arenas and the computer riders. It knows nothing about connections.
- `live` runs one match: its players, rounds, pauses and messages.
- `matchmaking` brings players of a similar rating together.
- `lobby` holds the live matches and private rooms.
- `records` keeps results and ratings. Matches are saved in the tables of the `game` app.
"""
