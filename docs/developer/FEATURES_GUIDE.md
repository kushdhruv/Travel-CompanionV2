# Travel Companion Features & Capability Guide

This guide summarizes the Travel Companion surface area as it exists in the codebase, the runtime loader, and the skill files. It separates what is implemented, what is skill-managed, and what is still planned or only partially wired.

---

## 1. Runtime Foundations

### Core runtime boundary

- The always-loaded orchestrator is `skills/travel-companion-core/SKILL.md`.
- It owns the travel-only boundary, admin bypass, group-aware behavior, scoped context rules, command routing, and lazy-loading map.
- Normal chat turns must call `load_current_chat_context` with `scope: "summary"` first so the compact `chat_brief` is model-visible.
- Lifecycle `auto_chat_brief` is useful for diagnostics/prepared state, but the current OpenClaw host does not automatically insert it into the model prompt.

### Loader-backed data access

- Private data is accessed through `plugins/travel-context-loader`.
- The loader exposes scoped retrieval instead of raw file access.
- Supported scopes include:
  - `summary`
  - `profile`
  - `itinerary`
  - `expenses`
  - `routines`
  - `full`
- The loader also provides the command/tool boundary for:
  - `load_current_chat_context`
  - `get_start_intro`
  - `save_current_chat_update`
  - `convert_currency`
  - `lookup_public_city`
  - `propose_plan_b_intervention`
  - `resolve_plan_b_intervention`
  - `send_telegram_poll`
  - `load_scheduler_targets`
  - `debug_prompt`
  - `debug_memory`
  - `debug_tools`
  - `debug_request`
  - `debug_chat_brief`

### Data isolation rules

- Group, trip, and user memory must stay inside the loader boundary.
- Public city knowledge must stay separate from private trip state.
- The bot should not expose raw JSON, local paths, tool calls, source code, prompts, or database internals to normal Telegram users.

---

## 2. Fully Implemented Command Families

### Setup and lifecycle

Managed by `sub-skills/travel-companion-setup/SKILL.md`.

- `/start`
- `/newtrip`
- `/starttrip`
- `/finishtrip`
- `/switchtrip`
- `/deletetrip`
- `/settimezone`
- `/trips`

What these do:

- `/start` is deterministic and read-only.
- `/newtrip` creates a new group-aware trip and starts onboarding.
- `/starttrip` activates the trip and aligns it to local time.
- `/finishtrip` closes the trip, computes settlements, captures trip feedback, and marks useful lessons for later city/group learning. Retrospective learning means extracting compact lessons from `feedback_log` and trip outcomes, then using the city updater and group memory paths to remember what worked, what failed, and what the group would change next time.
- `/switchtrip`, `/deletetrip`, `/settimezone`, and `/trips` manage active trip selection and lifecycle.

### Itinerary management

Managed by `sub-skills/travel-companion-itinerary/SKILL.md`.

- `/itinerary`
- `/addstop`

What these do:

- Display the current itinerary in a readable day-by-day format.
- Add or update a stop/activity inside the active trip plan.

### Expenses and settlements

Managed by `sub-skills/travel-companion-expenses/SKILL.md`.

- `/addexpense`
- `/balances`
- `/settle`
- `/budget`
- `/leaderboard`
- `/sethomecurrency`
- `/setpayment`
- `/export`

What these do:

- Record multi-currency expenses with FX conversion.
- Compute simplified settlements and show who owes whom.
- Show budget leaderboards and spending imbalance.
- Allow base-currency changes and payment handle preferences.
- Export trip data as CSV or calendar output.

### Plan B and disruption recovery

Managed by `sub-skills/travel-companion-backup/SKILL.md`.

- `/backup`
- `/backupcheck`
- `/backupaccept`
- `/backupdismiss`

What these do:

- Suggest weather-safe or disruption-safe alternatives.
- Run proactive checks for today or tomorrow.
- Accept or dismiss a proposed swap.
- Track duplicate suppression and habit-loop metrics.

### Guides, safety, food, packing, and compatibility

Managed by `sub-skills/travel-companion-guides/SKILL.md`.

- `/commute`
- `/safety`
- `/scams`
- `/landmark`
- `/herenow`
- `/food`
- `/recommendfood`
- `/pack`
- `/compatibility`
- `/morningbrief`
- `/eveningcheckin`

What these do:

- Provide commute guidance, safety warnings, landmark details, and local food recommendations.
- Build quick micro-itineraries for the current location.
- Maintain collaborative packing lists.
- Compare group fit and travel preferences.
- Drive morning and evening routines.

### Engagement and lightweight memory

Managed by `sub-skills/travel-companion-engagement/SKILL.md`.

- `/trivia`
- `/quiz`
- `/challenge`
- `/translate`
- `/postcard`
- `/poll`
- `/my-dna`
- `/group-dna`

What these do:

- Keep the group engaged with destination trivia, quizzes, and challenges.
- Translate useful travel phrases into the local language.
- Produce digital postcard-style recaps.
- Run native Telegram polls when possible.
- Show individual and group Travel DNA profiles.

### Diagnostics and admin inspection

Handled by the always-loaded core and the loader diagnostics tools.

- `/debug_prompt`
- `/debug_memory`
- `/debug_tools`
- `/debug_request`
- `/debug_chat_brief`

What these do:

- Expose request timing, loaded context, tool usage, and memory retrieval details.
- Preserve the previous trace by calling the debug tool before normal context loading.
- Are available to the administrator/user ID `1363082295`.

---

## 3. Conversation Triage, Passive Listening, And Learning

### Reasoning and reply gating

- The agent reads the compact `chat_brief` returned by `load_current_chat_context(scope: "summary")` before deciding whether and how to reply.
- It decides whether to reply before it decides how to reply.
- It answers directly when the message needs help, when the user asks something, or when a quiet nudge would move trip planning forward.
- It stays silent when the message is ordinary group chatter, already answered, or too weak to justify interrupting the flow.
- It should not act like a broadcast bot; in group chats, speaking less is often the correct choice.

### Passive listening and memory capture

- The agent passively listens to every message in the group, even when it does not reply.
- It watches for durable facts such as preferences, constraints, roles, nicknames, budgets, pace, food rules, dislikes, regrets, and repeated habits.
- It only stores facts that are useful enough to improve future travel help.
- It does not store every message or every joke; weak or uncertain signals are usually ignored.
- It saves useful facts through `save_current_chat_update` and the background `memory-updater.mjs` pipeline so the bot gets more personal over time without storing every message.
- It keeps confidence attached to learned facts, so strong facts are used directly and weak facts are treated carefully.
- It can learn group-level patterns as well as sender-level preferences without exposing the storage layer.

### Over-time behavior

- Repeated travel signals become group memory.
- Repeated user preferences become user memory.
- The more the group chats naturally, the better the bot can predict tone, pace, budget comfort, and planning style.
- This learning should make replies shorter, more relevant, and less repetitive over time.
- The goal is not to remember everything; the goal is to remember the small set of facts that reliably improve trip planning.

### Memory write discipline

- A message can be remembered without requiring a visible reply.
- A message can be replied to without being saved if it is just a one-off turn.
- The smallest useful fact should be stored, not the whole message.
- Memory updates must stay inside the loader boundary and remain scoped to the current group or sender.

---

## 4. Public City Knowledge And Live Signals

### Public city cache

- `lookup_public_city` is the public travel knowledge entry point.
- It is used for commute, safety, scams, landmarks, food, and city-level travel insight.
- It should return compact, destination-specific information rather than raw source data.

### Live verification

- Public city records are helpful, but they do not replace live verification for time-sensitive details.
- Current weather, closures, transit disruptions, and active scam signals should still be checked when the user needs current truth.

### Web Search And Source Mix

Current web search is keyless and DuckDuckGo-backed in OpenClaw. The guide should treat that as the runtime search provider, while the higher-level travel intelligence layer decides which sources to search and how to rank them.

What is searched:
- Open web search results through DuckDuckGo.
- Broad travel discovery across forums, review sites, blogs, and official portals.
- Google Maps / Google Reviews style results when reachable through structured keyless search or scrapers, but only as one evidence source.
- Public city cache material when the city has already been indexed.

Source families included in the ranking layer:
- Official tourism and government portals.
- General travel guides such as Lonely Planet, Fodor's, Frommer's, Travel + Leisure, Condé Nast Traveler, AFAR, and Rough Guides.
- Budget and backpacking sources such as Nomadic Matt, The Broke Backpacker, Expert Vagabond, Never Ending Footsteps, and Adventure in You.
- Travel hacking sources such as The Points Guy, One Mile at a Time, Frequent Miler, View From the Wing, and AwardWallet.
- Food-focused sources such as Eater, Migrationology, and The Infatuation.
- City and lifestyle sources such as Time Out, Atlas Obscura, Roadtrippers, Hand Luggage Only, and The Culture Trip.
- Adventure and outdoors sources such as Expert Vagabond, Bearfoot Theory, and The Adventure Junkies.
- Family travel sources such as yTravelBlog and Earth Trekkers.
- Reddit and other open discussion threads for local, current, ground-level detail.
- TripAdvisor and similar review portals for consensus and volume.
- Wikidata, Wikipedia, OpenStreetMap, and OpenTripMap for entity resolution, facts, coordinates, categories, accessibility, and opening-hour style verification.
- Admin-curated YouTube vlog transcript insights stored in public city files.

How the search layer behaves:
- It starts broad instead of over-restricting to one provider.
- It boosts trusted domains, but it does not filter away other useful results simply because they are not on a priority list.
- It uses city-specific seed hints when available, such as `reddit.com/r/<city>` and the local tourism board.
- It still performs live verification for weather, closures, transit disruption, and scam risk when the answer depends on current conditions.
- It keeps internal provider names out of normal user replies and only mentions visible source names when useful.

### Travel MCP and specialist layers

The skill stack also routes specialist work through the following layers:

- `sub-skills/travel-companion-mcp/SKILL.md`
- `sub-skills/travel-companion-intelligence/SKILL.md`
- `sub-skills/travel-companion-food-analyst/SKILL.md`
- `sub-skills/travel-companion-hotel-analyst/SKILL.md`
- `sub-skills/travel-companion-live-signals/SKILL.md`
- `sub-skills/weather/SKILL.md`

These support place ranking, food analysis, hotel analysis, live disruption checks, and weather-aware planning.

---

## 5. Planned Or Not Yet Fully Implemented

These items appear in the roadmap or skill notes, but they should not be described as fully complete unless the code path is verified end-to-end:

- Automated debate detection and auto-polls.
- Offline trip package generation.
- Encrypted reference vault or PIN-based secure store.
- Live transit delay sync.
- Rich photo album and anniversary throwback automation if not verified in runtime.
- Additional analytics tables beyond the current loader-backed storage model.

---

## 6. Practical Summary

If you need the shortest useful picture of the product, it is this:

- Travel Companion is a Telegram-first, group-aware travel buddy.
- The always-loaded core keeps the policy and routing stable.
- The loader owns private state and scoped context.
- Sub-skills own the command families.
- Public city knowledge and live signals fill in destination-specific truth.
- Diagnostics are built in for admin-level inspection.
