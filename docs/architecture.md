# Architecture

[← Back to the README](../README.md)

## Request flow

Nginx is the entry point for the application. It terminates TLS and routes by path:

| Path | Destination |
| --- | --- |
| `/ws/*` | Django Channels (WebSockets) |
| `/api/upload` | Next.js route that uploads pictures of signed-in users to Cloudinary |
| `/api/*`, `/admin/*`, `/static/*`, `/media/*` | Django |
| everything else | Next.js |

The back end is one ASGI application. HTTP requests go to Django REST Framework views, and WebSocket connections go through a JWT middleware that reads the access token from the `token` query parameter.

## Sign-in

A password, or an OAuth provider, gives an access and a refresh token (JWT). When two-factor authentication is on, this first step only gives a proof that is valid for 5 minutes, and `/api/two-fa` exchanges it and a code for the tokens. The admin site asks for the code too.

A new password, a new email address and turning 2FA on or off need a confirmation: a 2FA code when 2FA is on, otherwise the current password. Five wrong codes or passwords in a row block these checks for 15 minutes. The rules are in [`confirmation.py`](../app/back-end/authentication/confirmation.py).

## Back-end applications

| Application | Responsibility |
| --- | --- |
| `authentication` | User model, sign-up, sign-in, OAuth (42, Google, GitHub), two-factor codes |
| `game` | Match engine, matchmaking, tournaments, achievements, game settings |
| `chat` | Direct messages between friends |
| `dashboards` | Profiles, friendships, presence, notifications, match history |
| `compu_ai` | Player statistics and the Prophet score forecast |

The full REST reference is generated from the code and served at `/api/schema/swagger/`.

## Real-time endpoints

| Endpoint | Purpose |
| --- | --- |
| `/ws/user_data` | Presence of friends and notifications |
| `/ws/chat/<room>` | Chat messages |
| `/ws/pingpong/` | Online matches, public or private |
| `/ws/pingpong/private/` | Creates a private room and notifies the invited player |
| `/ws/pingpong/tournament/<id>/` | Tournament matches, or spectating with `watch=true` |

During a match the client sends only three actions: `paddle_move`, `paddle_stop` and `pause`. Everything else is decided by the server.

## Life of an online match

```mermaid
sequenceDiagram
    participant A as Player A
    participant S as Game server
    participant B as Player B
    A->>S: connect
    S-->>A: created (waiting in a room)
    B->>S: connect
    S-->>B: joined
    S-->>A: load_game, start_game
    S-->>B: load_game, start_game
    loop about 60 times per second
        A->>S: paddle_move / paddle_stop
        B->>S: paddle_move / paddle_stop
        S-->>A: ball and paddle positions
        S-->>B: ball and paddle positions
    end
    S->>S: first to 7: save match, XP, rank, achievements
    S-->>A: result
    S-->>B: result
```

- **Pause.** Each player can pause twice. A pause lasts 20 seconds.
- **Disconnect.** The match waits 20 seconds for the player to return. After that, the opponent wins. If both players leave, the match ends without a result.
- **Speed.** The ball speed is a setting with three levels. In an online match, the player who opened the room sets it.

Active rooms are held in the memory of the back-end process, so matches do not survive a restart and the back end runs as a single process.

## Tournaments

A tournament starts when eight players have joined. The four quarter-finals run in parallel, each semi-final starts as soon as both of its players are known, and the final follows.

## Achievements

| Achievement | How to earn it |
| --- | --- |
| Early Bird | Win a quarter-final in under three minutes |
| Frontrunner | Win a tournament final within five minutes |
| Unstoppable Force | Win a tournament at the highest ball speed |
| Speedy Victory | Win 7–0 in under three minutes |
| Twenty Wins | Win 20 games |
| Table King/Queen | Win ten games in a row |

## How pages are rendered

| Pages | Rendering |
| --- | --- |
| Landing, sign-in, sign-up | Static files made at build time. The 3D scene loads after the text. |
| Signed-in pages | A static frame (menus and friends) made at build time. The browser then loads the player's data and changes pages inside the frame. |
| `/profile/[username]`, tournament pages | Rendered by the Next.js server on request, because the address holds a name or an id. |

- [`(app)/layout.tsx`](<../app/front-end/src/app/(app)/layout.tsx>) holds the frame, the session and the WebSocket for all the signed-in pages, so they stay in place when the page changes.
- [`pageData.ts`](../app/front-end/src/lib/pageData.ts) remembers what each page loaded. A page that is opened again shows it at once, then updates.
- [`middleware.ts`](../app/front-end/src/middleware.ts) sends visitors without a session to the sign-in page.

## Data model

```mermaid
erDiagram
    USER ||--o{ MATCH : plays
    USER ||--o{ FRIENDSHIP : has
    USER ||--o{ MESSAGE : sends
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ GAME_TABLE : customises
    USER ||--o{ USER_ACHIEVEMENT : earns
    ACHIEVEMENT ||--o{ USER_ACHIEVEMENT : "awarded as"
    TOURNAMENT ||--o{ TOURNAMENT_MATCH : contains
    MATCH ||--o{ TOURNAMENT_MATCH : "is part of"
```

- [Full database diagram](ft_transcendence.pgerd.png), including the tables Django creates
- [Use case diagram](use_case.drawio.png)

## Observability

**Metrics.** Prometheus scrapes Django, PostgreSQL, Redis and the containers (through cAdvisor). Grafana starts with a dashboard for each. Alertmanager sends email when a service is down, or when CPU, memory, latency or error rates cross the limits in [`alert_rules.yml`](../services/prometheus-grafana/prometheus/alert_rules.yml).

**Logs.** Filebeat collects container logs and sends them through Logstash to Elasticsearch, with one index per container per day. Logstash reads the level of each line and the parts of each Nginx request, and hides sign-in tokens. Logs are archived, then deleted after 7 days. Kibana starts with a dashboard of traffic and errors. The limits are in the [configuration guide](configuration.md#logging). Traffic between these services uses TLS certificates generated at first start.
