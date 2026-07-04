# Travel Companion Stack - Skills & Runtime Index

This document maps the current Travel Companion instruction and runtime layers. Skills describe behavior; user/group/trip memory lives in the loader-backed data store, never in markdown instructions.

## 1. Instruction Layout

### Always-Loaded Skill

- `skills/travel-companion-core/SKILL.md`
  - Primary user-facing orchestrator.
  - Owns the travel/system boundary, admin bypass, group-aware behavior contract, context scope rules, command routing, and lazy-loading map.
  - Must stay compact enough for every turn.

### Lazy-Loaded Command Sub-Skills

These files live under `sub-skills/` so they are loaded only for matching commands or intents:

- `sub-skills/travel-companion-setup/SKILL.md` - `/start`, `/newtrip`, `/starttrip`, `/finishtrip`, `/switchtrip`, `/deletetrip`, `/settimezone`, `/trips`.
- `sub-skills/travel-companion-itinerary/SKILL.md` - `/itinerary`, `/addstop`.
- `sub-skills/travel-companion-expenses/SKILL.md` - `/addexpense`, `/balances`, `/settle`, `/budget`, `/leaderboard`, `/sethomecurrency`, `/setpayment`, `/export`.
- `sub-skills/travel-companion-backup/SKILL.md` - `/backup`, `/backupcheck`, `/backupaccept`, `/backupdismiss`.
- `sub-skills/travel-companion-engagement/SKILL.md` - `/trivia`, `/quiz`, `/challenge`, `/translate`, `/postcard`, `/poll`, `/my-dna`, `/group-dna`.
- `sub-skills/travel-companion-guides/SKILL.md` - `/commute`, `/safety`, `/scams`, `/landmark`, `/herenow`, `/food`, `/recommendfood`, `/pack`, `/compatibility`, `/morningbrief`, `/eveningcheckin`.
- `sub-skills/travel-companion-reminders/SKILL.md` - `/remind`, `/reminders`, `/rmreminder`.

### Lazy-Loaded Service Sub-Skills

- `sub-skills/travel-companion-mcp/SKILL.md` - routing and normalized service output contracts.
- `sub-skills/travel-companion-intelligence/SKILL.md` - place discovery, ranking, public cache usage.
- `sub-skills/travel-companion-food-analyst/SKILL.md` - dining, dietary, authenticity, hygiene analysis.
- `sub-skills/travel-companion-hotel-analyst/SKILL.md` - lodging safety, cleanliness, fees, value.
- `sub-skills/travel-companion-live-signals/SKILL.md` - weather, closure, scam, transit signals.
- `sub-skills/weather/SKILL.md` - keyless weather provider instructions.

Utility skills such as Playwright remain under `sub-skills/` and are not part of the default Travel Companion prompt.

## 2. Runtime Data Boundary

The `travel-context-loader` plugin owns private data access. Normal Telegram operation must use:

- `load_current_chat_context`
- `get_start_intro`
- `save_current_chat_update`
- `convert_currency`
- `lookup_public_city`
- `propose_plan_b_intervention`
- `resolve_plan_b_intervention`
- `send_telegram_poll`
- `send_place_image`
- `load_scheduler_targets`
- diagnostics tools for admin/debug use

Private user, group, trip, expense, Travel DNA, regret, and persona data must not be stored in skill markdown. The loader returns scoped slices (`summary`, `profile`, `itinerary`, `expenses`, `routines`, `full`) so the agent does not load more than it needs.

## 3. Group-Aware Context Strategy

The main product advantage is that the bot behaves like a group-aware travel buddy. For low-latency casual turns, the runtime should preload a compact `chat_brief` containing group persona, sender persona, active trip basics, participant names, hard constraints, and recent memory highlights.

The LLM should use that brief for greetings, light banter, and simple travel questions. It should call deeper scoped loads only for commands or decisions that need more data.

## 4. Generated Outputs And Public Caches

Generated exports/postcards, public city/place/search caches, FX cache, and scheduler projections are allowed runtime artifacts. They are not private memory instruction files, and normal Telegram replies should not expose local filesystem paths.
