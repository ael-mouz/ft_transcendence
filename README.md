<p align="center">
  <img src="docs/assets/banner.svg" alt="ft_transcendence: real-time 3D Pong with tournaments, live chat and player statistics" width="100%">
</p>

<p align="center">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white">
  <img alt="Django" src="https://img.shields.io/badge/Django-REST%20%2B%20Channels-092E20?logo=django&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white">
  <img alt="Redis" src="https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white">
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-ff4655"></a>
</p>

**ft_transcendence** is a multiplayer Pong and air hockey platform that runs in the browser. Players meet in real-time 3D matches or eight-player knockout tournaments, chat with friends, earn achievements and follow their progress on a statistics dashboard.

It is the final project of the [42](https://42.fr) common core, built by a team of four.

**[Play the live demo](https://ft-transcendence-pong.onrender.com)**. It runs on free servers that sleep when idle, so the first visit after a quiet period can take a minute or two to load.

[Screenshots](#screenshots) · [Features](#features) · [Architecture](#architecture) · [Getting started](#getting-started) · [Documentation](#documentation) · [Team](#team)

## Screenshots

<img src="docs/assets/screenshots/landing.webp" alt="Landing page with a turning 3D arcade table and the headline First to seven wins" width="100%">

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/play.webp" alt="The play page with three games, a party and online friends" width="100%"><br><sub>Play, with your party</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/game.webp" alt="An arcade match on the ice arena" width="100%"><br><sub>Arcade match</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/hockey.webp" alt="An air hockey match above a neon city" width="100%"><br><sub>Air hockey</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/tournaments.webp" alt="Two open tournaments with their seats" width="100%"><br><sub>Tournaments</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/career.webp" alt="A career page with ranks, form, badges and matches" width="100%"><br><sub>Career</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/statistics.webp" alt="Win rate over time, rallies and score margins" width="100%"><br><sub>Statistics</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/match.webp" alt="A match report with the lead point by point and key moments" width="100%"><br><sub>Match report</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/friends.webp" alt="The friends page with a chat" width="100%"><br><sub>Friends and chat</sub></td>
  </tr>
</table>

<img src="docs/assets/screenshots/terminal.webp" alt="The same match in a terminal and in the opponent's browser" width="100%">

<sub>Screenshots show sample data.</sub>

## Features

### Play

- **A lobby for every match.** Pick a mode, invite up to three friends into your party, and the host takes everybody into the match.
- **Online matches.** The server runs the ball, paddles and score, and streams the state to both players over WebSockets. First to 7 wins.
- **Arcade or classic.** Arcade matches have four arenas that change the rules, five kinds of power-ups, and eight characters with one attack each. Classic is plain Pong.
- **Four at one table.** On a square table everyone guards one side with five lives, and the last player left wins. Four people meet through the queue, and computers can take the empty places.
- **Air hockey, a second game.** Strike the puck with a round mallet you move freely in your half, with a mouse, the keyboard or a finger. It has online matches, computer opponents, arcade arenas and attacks, and its own rank.
- **Tournaments.** Eight players, single elimination, with quarter-finals, semi-finals and a final. Matches in progress can be followed live.
- **Scores nobody can change.** The results of each online tournament are copied to a smart contract on an Ethereum test network, and the results page checks them against it.
- **Local play.** Two players on one keyboard or one touch screen, as a single match or a full local tournament.
- **Play now.** A visitor can try a match against the computer from the landing page, without an account.
- **Versus computer.** Practice alone at three levels. The computer sees the table once a second and moves no faster than you.
- **Phones and tablets.** Every screen fits a phone or a tablet, upright or on its side, and every game mode has touch controls.
- **Your browser.** Chrome, Edge, Firefox and Safari. If a browser can't draw 3D, the game says so and explains what to change.
- **Play from a terminal.** `make play` opens the game in a terminal window, against people who play in their browser. See the [terminal guide](docs/terminal.md).
- **Disconnect handling.** A player who drops has 20 seconds to come back before the match is forfeited.
- **Your table.** Choose the table, ball and paddle colours, the camera angle and the ball speed.
- **English, French and Arabic.** Change the language from any page. Arabic turns the whole layout from right to left.
- **For players with low vision or none.** High contrast, text up to 150%, screen reader support, every page usable from the keyboard, and tones that let you follow the ball by ear.

### Connect

- **Live chat** between friends, with blocking and invitations to a private match.
- **Friends and presence**, with real-time online status and notifications.
- **Careers** with a rank emblem for each game, from Bronze III to Master, every match with filters, badges, and your record against that player.

### Progress

- **Twelve badges** with visible progress and how many players have them, such as winning 7–0 in under three minutes or ten matches in a row.
- **XP, levels and a leaderboard**, updated after each online match.
- **Statistics** with win rate, scores and a forecast of future scores built with [Prophet](https://facebook.github.io/prophet/).
- **Match reports** with the lead point by point, the key moments and both players side by side.
- **CSV export** of game history from the career page.

### Accounts

- Email and password, or OAuth with **42**, **Google** and **GitHub**.
- JWT-authenticated API and WebSockets, with optional two-factor authentication through an authenticator app.
- **A firewall and a vault.** ModSecurity refuses attacks before they reach the game, and HashiCorp Vault keeps the passwords and keys.
- **Privacy controls** to download your data, anonymize your profile or delete your account.

## Architecture

```mermaid
flowchart LR
    Browser["Browser"] -->|HTTPS / WSS| Nginx["Nginx + ModSecurity"]
    Terminal["Terminal"] -->|HTTPS / WSS| Nginx
    Nginx -->|pages| Next["Next.js + Three.js"]
    Nginx -->|"/api, /ws"| Django
    subgraph Django["Django REST + Channels"]
        Accounts["accounts"]
        Social["social"]
        Games["games"]
        Statistics["statistics"]
    end
    Django --> Postgres[("PostgreSQL")]
    Django <--> Redis[("Redis")]
    Games -->|tournament scores| Chain["Ethereum test chain"]
    Vault["Vault"] -.->|secrets| Django
    Django -.->|metrics| Monitoring["Prometheus + Grafana"]
    Django -.->|container logs| Logging["Filebeat + ELK"]
```

| Layer | Technology |
| --- | --- |
| Front end | Next.js 15, React 19, TypeScript, Three.js, Bootstrap, Chart.js, Recharts |
| Back end | Django, Django REST Framework, Channels, Simple JWT, drf-spectacular |
| Data | PostgreSQL, Redis (Channels layer), Cloudinary (avatars) |
| Blockchain | Solidity, web3.py, Anvil (local test chain) |
| Infrastructure | Docker Compose, Nginx with TLS |
| Security | ModSecurity with the OWASP Core Rule Set, HashiCorp Vault |
| Observability | Prometheus, Alertmanager, Grafana, Elasticsearch, Logstash, Kibana, Filebeat |

The diagram shows the full Docker Compose stack. The live demo runs only the front end, the back end with its four services in one process, and a PostgreSQL database.

The [architecture guide](docs/architecture.md) covers the services, the match lifecycle, the WebSocket messages and the data model. The [theme guide](docs/theme.md) covers the colors, components, sounds and motion.

## Getting started

### Requirements

- Docker with Compose, and GNU Make
- Free ports 80, 443, 3002, 5601, 9090 and 9200
- Enough memory for the full stack, which includes Elasticsearch

### Run it

```bash
# 1. From the root of your clone, create the two environment files
cp .env.example .env
cp app/front-end/.env.example app/front-end/.env

# 2. Fill in both files (see docs/configuration.md). Passwords can stay empty.

# 3. Build the images and start the stack
make start
```

Open **https://localhost** and accept the self-signed certificate.

The first start creates the passwords. `make secret-show name=DJANGO_SUPERUSER_PASSWORD` shows the one of the Django admin.

To try the app with sample users and matches, run `make data-generator`.

### Everyday commands

| Command | What it does |
| --- | --- |
| `make` | List every available target |
| `make up` / `make down` | Start or stop the containers |
| `make play` | Play from this terminal |
| `make logs` | Follow the logs |
| `make restart` | Restart the containers |
| `make secrets` | List the passwords and keys in Vault, without their values |
| `make re` | **Erase the database**, then rebuild and start again |

### Services

| Service | Address |
| --- | --- |
| Application | https://localhost |
| API reference (Swagger) | https://localhost/api/schema/swagger/ |
| Django admin | https://localhost/admin/ |
| Grafana | https://localhost:3002 |
| Prometheus | https://localhost:9090 |
| Kibana | https://localhost:5601 |

## Project structure

```text
.
├── app/
│   ├── back-end/          Django project, run as four services
│   │   ├── ft_transcendence/ settings, the services and their calls
│   │   ├── authentication/   accounts, OAuth, 2FA
│   │   ├── game/             matches, tournaments, achievements
│   │   ├── party/            the lobby: parties of friends
│   │   ├── guests/           matches without an account
│   │   ├── career/           ranks, match history, badges
│   │   ├── hockey/           air hockey: rules, computer opponent, rank
│   │   ├── chat/             direct messages
│   │   ├── dashboards/       profiles, friends, notifications
│   │   ├── stats/            the numbers of each match and rank
│   │   ├── compu_ai/         statistics and score forecast
│   │   ├── blockchain/       smart contract for tournament scores
│   │   └── privacy/          data export, anonymization, account deletion
│   ├── front-end/         Next.js application
│   ├── terminal/          the game for a terminal, in Python
│   └── data-base/         PostgreSQL image
├── services/
│   ├── nginx/             reverse proxy, TLS and firewall
│   ├── caddy/             certificates, on a public server
│   ├── server/            installer for a public server
│   ├── codespaces/        scripts that start the stack in GitHub Codespaces
│   ├── vault/             passwords and keys
│   ├── redis/             Channels layer
│   ├── blockchain/        local Ethereum test chain
│   ├── prometheus-grafana/   metrics, alerts, dashboards
│   └── elk/               log pipeline
├── docs/                  guides and diagrams
├── docker-compose.yml
├── docker-compose.server.yml   added on a public server
├── docker-compose.codespaces.yml   added in GitHub Codespaces
└── Makefile
```

## Documentation

- [Architecture](docs/architecture.md): request flow, the four services, match lifecycle, WebSocket messages, data model
- [Terminal](docs/terminal.md): playing from a terminal, its keys and how it works
- [Security](docs/security.md): the firewall, its rules and exceptions, and the vault
- [Hosting](docs/hosting.md): the whole stack on one public server, with a script that installs it, or in GitHub Codespaces
- [Configuration](docs/configuration.md): every environment variable, with values for local use

## Team

| | GitHub |
| --- | --- |
| Zakariae Mrabet | [@zakarm](https://github.com/zakarm) |
| Aimen El Mouzammil | [@ael-mouz](https://github.com/ael-mouz) |
| Othmane Nouakchi | [@Nouakchi](https://github.com/Nouakchi) |
| Marouane | [@Mushigarou](https://github.com/Mushigarou) |

## License

Released under the [MIT License](LICENSE).
