# MEMORY.md - Travel Companion Memory

## Section Index

- **Purpose & Scope**: what this file is for.
- **Storage Layout**: source-of-truth paths under `data/`.
- **Logical Records**: the main group, trip, expense, city, and scheduler objects.
- **Retrieval Policy**: which loader scope to use.
- **Persona Memory Policy**: what user and group facts are worth keeping.
- **Reliability Rules**: when memory writes should be skipped or hedged.
- **Async Pipelines**: background persona and city updates.

## Purpose & Scope

This file defines the memory policy and logical data model for the Travel Companion agent. It is a reference and boundary file for the standalone Travel Companion workspace configured by `TRAVEL_COMPANION_PROJECT_ROOT`.

## Storage Layout

All durable Travel Companion data must stay under `data/`.

- `data/groups/`: source of truth for Telegram group records, direct-message conversation records, active trips, expenses, group personas, and chat-scoped user personas
- `data/users/`: retired legacy storage; do not read or write it at runtime
- `data/cities/`: public city knowledge such as commute, safety, landmarks, and dining
- `data/scheduler/routine_registry.json`: cron-friendly routine dispatch targets
- `data/diagnostics/`: daily traces and a recent sliding window for debugging
- `data/samples/`: examples only, never source of truth
- `data/trips/exports/`: generated exports only

The legacy SQLite path `data/travel_companion.db` is deprecated and retained only for compatibility with path resolution.

## Logical Records

The runtime uses JSON files, but the main logical record types are still:

### 1. Group Record

Maps a Telegram group to its active trip, preferences, and group memory.

Key fields include:

- `group_id`
- `group_title`
- `active_trip_id`
- `trip_ids`
- `authorized_admins`
- `delivery`
- `routine_preferences`
- `packing_list`
- `taste_profile`
- `profile_variables`
- `payment_preferences`
- `created_at`

Group-wide personality and memory should live under `profile_variables`, especially:

- `group_persona`
- `group_vibe`
- `conversation_style`
- `memory_events`
- `user_personas`

### 2. Trip Record

Stores the planning and execution state of a trip.

Key fields include:

- `trip_id`
- `group_id`
- `trip_name`
- `status`
- `timezone`
- `trip_window`
- `destinations`
- `participants`
- `itinerary`
- `current_trip_state`
- `feedback_log`
- `photo_gallery`
- `home_currency`
- `tickets`

### 3. Expense Record

Stores currency-safe expense entries.

Key fields include:

- `expense_id`
- `trip_id`
- `logged_amount`
- `logged_currency`
- `converted_amount`
- `fx_rate`
- `fx_source`
- `fx_fetched_at`
- `description`
- `paid_by`
- `split_between`

### 4. Public City Record

Stores public travel knowledge curated from feedback and ingestion.

Key fields include:

- `city_name`
- `commute_guide`
- `safety_warnings`
- `landmark_directory`
- `dining_directory`
- `last_updated`

### 5. Scheduler Registry

Stores routine dispatch targets for external cron dispatchers.

Each target should include at least:

- `group_id`
- `active_trip_id`
- `trip_status`
- `trip_timezone`
- `delivery`

## Retrieval Policy

`travel-context-loader` supports scoped private context loads. Prefer the smallest scope that can answer the request.

- `summary`: group and active-trip basics only
- `itinerary`: schedule, participants, current state, and tickets
- `expenses`: expense ledger and settlement context
- `profile`: group preferences, personas, and participants
- `routines`: delivery and routine settings
- `full`: compatibility mode only when the whole active trip is required

## Persona Memory Policy

Travel Companion should store facts only when they make it a better travel guide or known friend.

Good memory targets:

- names and nicknames
- food constraints and preferences
- budget style and comfort level
- pace, fatigue pattern, and rest preference
- transport and lodging preferences
- weather sensitivity
- recurring companions and decision roles
- group vibe and conversation style
- durable social signals such as humor style, teasing comfort, language mix, decision fatigue, hype vs calm preference, and social energy
- regret signals, vetoes, and durable dislikes

Do not store:

- greetings or one-off jokes
- temporary mood swings unless they repeat and affect travel planning
- weak guesses presented as fact
- secrets, credentials, private documents
- sensitive medical, legal, or financial detail unless the product explicitly requires it and the storage path is appropriate

Use one-off mood from the current message to shape the current reply, but store only durable or repeated mood/vibe patterns. Rewrite persona summaries cohesively instead of appending repetitive fragments.

## Reliability Rules

- Private-chat persona belongs in `data/groups/telegram_<positive_chat_id>.json` under `profile_variables.user_personas[userId]`.
- Group-local persona belongs in `data/groups/telegram_<negative_group_id>.json` under `profile_variables.user_personas[userId]`.
- The same Telegram sender in a DM and in a group must remain two separate persona records because the chat file is the isolation boundary.
- The loader should override participant profile views with group-local persona where appropriate.
- Memory should be saved with confidence, not certainty theater. Weak signals should be hedged, verified, or skipped.
- If background memory updaters fail, the default behavior is to skip the write and log the failure rather than inventing fallback state.
- Deterministic memory fallback should run only when explicitly enabled by environment flags.

## Async Pipelines

### Persona Narrative Updates

To avoid adding latency to normal replies:

- `scripts/memory-updater.mjs` is the canonical background updater after assistant response.
- Run it in `user` mode for chat-scoped sender persona updates and `group` mode for group persona, group vibe, roles, constraints, and group conversation style.
- Legacy script names may exist for compatibility, but new runtime wiring should use `memory-updater.mjs`.
- These updaters should capture durable travel and social signals, not raw transcript clutter

### Plan B Habit Loop State

For proactive recovery and restraint learning, use `trips.current_trip_state` to store:

- `pending_interventions`
- `habit_loop_metrics`
- counts for checks, proposals, acceptances, dismissals, and timestamps

Use acceptance and dismissal patterns to decide whether proactive advice is building trust or creating noise.

### Public City Update Pipeline

To aggregate crowdsourced travel data asynchronously:

- track whether trip feedback has already been merged into city knowledge
- spawn `scripts/city-updater.mjs` only when a group trip has unmerged feedback
- anonymize and merge useful feedback back into public city records
