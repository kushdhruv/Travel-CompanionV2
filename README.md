# Travel Companion

[![Telegram Bot API](https://img.shields.io/badge/Telegram-Bot%20API-26A5E4?style=flat-square&logo=telegram&logoColor=white)](https://core.telegram.org/bots/api)
[![Agent Harness](https://img.shields.io/badge/Harness-OpenClaw-000000?style=flat-square)](https://github.com/openclaw)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://docker.com)

A conversational travel assistant deployed over Telegram, built on the [OpenClaw](https://github.com/openclaw) agent harness. It plans trips, tracks shared expenses, and remembers what each traveller actually likes — across both direct chats and group conversations.


---

## What it does

**Trip management** — create, switch between, start, and finish trips; per-trip timezone handling.

**Itinerary planning** — build day-by-day itineraries, add stops, and get commute, safety, and landmark guidance for a destination.

**Shared expenses** — log expenses, view running balances, settle up between travellers, set a budget and home currency, and export a record of the trip.

**Travel DNA** — a persistent preference profile per traveller, plus a combined group profile and a compatibility check, so recommendations improve the more the group uses it.

**Live context** — web search and keyless weather lookups for current conditions, closures, and local signals.

**Group coordination** — full support for Telegram group chats, with each group's trip data isolated from every other conversation.

---

## Architecture

The agent is structured as a small always-loaded core plus command modules that load on demand, so each turn only pulls in the instructions it actually needs.

```
skills/travel-companion-core/     # always loaded — routing, scope rules, group behaviour
sub-skills/
  travel-companion-setup/         # trip lifecycle commands
  travel-companion-itinerary/     # itinerary and stops
  travel-companion-expenses/      # expenses, balances, settlement
  travel-companion-guides/        # commute, safety, food, packing, briefings
  travel-companion-engagement/    # trivia, quizzes, Travel DNA, polls
  travel-companion-reminders/     # reminders
  travel-companion-backup/        # backup and restore
  travel-companion-mcp/           # service routing and output contracts
  travel-companion-intelligence/  # place discovery and ranking
  travel-companion-food-analyst/  # dining and dietary analysis
  travel-companion-hotel-analyst/ # lodging analysis
  travel-companion-live-signals/  # weather, closures, transit
plugins/travel-context-loader/    # the only path to private trip data
memory/                           # loader-backed data store
```

### Data boundary

Trip, user, and group memory lives in a loader-backed data store, never in the instruction files. The `travel-context-loader` plugin owns all private data access and exposes a deliberately narrow tool surface:

| Tool | Purpose |
|---|---|
| `load_current_chat_context` | Read a compact brief for the current chat |
| `save_current_chat_update` | Write updates scoped to the current chat |
| `lookup_public_city` | Read-only public city data |

Because the agent can only reach private data through these tools, one group's trip data cannot leak into another conversation.

---

## Tech stack

- **Agent harness:** OpenClaw
- **Runtime:** Node.js
- **Interface:** Telegram Bot API
- **Deployment:** Docker Compose
- **Configuration:** JSON-based agent config with environment overrides

---

## Getting started

### Prerequisites

- Docker and Docker Compose
- A Telegram bot token from [@BotFather](https://t.me/BotFather)

### Setup

```bash
git clone https://github.com/kushdhruv/Travel-CompanionV2.git
cd Travel-CompanionV2

cp .env.example .env
# fill in your Telegram bot token and any service credentials

cp openclaw.example.json openclaw.json
# adjust agent configuration as needed

docker compose -f docker-compose.standalone.yml up -d
```

Message your bot on Telegram and send `/start` to begin.

---

## Commands

### Trips
`/start` `/newtrip` `/starttrip` `/finishtrip` `/switchtrip` `/deletetrip` `/trips` `/settimezone`

### Itinerary
`/itinerary` `/addstop`

### Expenses
`/addexpense` `/balances` `/settle` `/budget` `/leaderboard` `/sethomecurrency` `/setpayment` `/export`

### Guides
`/commute` `/safety` `/scams` `/landmark` `/herenow` `/food` `/recommendfood` `/pack` `/morningbrief` `/eveningcheckin`

### Engagement
`/trivia` `/quiz` `/challenge` `/translate` `/postcard` `/poll` `/my-dna` `/group-dna` `/compatibility`

### Reminders
`/remind` `/reminders` `/rmreminder`

### Backup
`/backup` `/backupcheck` `/backupaccept` `/backupdismiss`

---

## Repository layout

| Path | Contents |
|---|---|
| `skills/` | Always-loaded core skill |
| `sub-skills/` | Lazy-loaded command and service modules |
| `plugins/` | Context loader plugin |
| `memory/` | Loader-backed data store |
| `config/` | Agent configuration |
| `docs/` | Design and runtime notes |
| `scripts/` | Operational scripts |
| `tests/` | Test suite |

Runtime boundary documents — `AGENTS.md`, `SKILLS.md`, `TOOLS.md`, `MEMORY.md`, `SERVICES.md`, `IDENTITY.md`, `HEARTBEAT.md`, `SOUL.md` — define the agent's scope, tool contracts, and behaviour rules.

---

## Status

Actively developed. Built during the AI Generalist Accelerator Programme at Sawai Labs.
