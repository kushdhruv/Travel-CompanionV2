# Database Loader Tools Reference Guide (`travel-context-loader`)

This document provides a detailed reference for all database tools exposed by the `travel-context-loader` plugin in [plugins/travel-context-loader/index.js](file:///c:/Users/dhruv/.openclaw/workspace/projects/travel-companion/plugins/travel-context-loader/index.js). These tools mediate access to the JSON database files to enforce security boundaries, group isolation, and scoped context retrieval.

---

## Table of Tools

1. [`load_current_chat_context`](#1-load_current_chat_context) - Loads active trip, group, and participant data.
2. [`get_start_intro`](#2-get_start_intro) - Returns the deterministic two-part `/start` welcome introduction.
3. [`save_current_chat_update`](#3-save_current_chat_update) - Patches group, trip, expense, and user profile records.
4. [`convert_currency`](#4-convert_currency) - Converts expense amounts through daily FX cache, Frankfurter v2, and ExchangeRate-API fallback.
5. [`lookup_public_city`](#5-lookup_public_city) - Queries compact public city insights for commute, safety, landmarks, food, stay areas, itinerary patterns, budget, season/weather, local tips, and audience fit.
6. [`propose_plan_b_intervention`](#6-propose_plan_b_intervention) - Proposes a Plan B backup itinerary alternative for a slot at risk.
7. [`resolve_plan_b_intervention`](#7-resolve_plan_b_intervention) - Accepts or dismisses a proposed Plan B swap.
8. [`load_scheduler_targets`](#8-load_scheduler_targets) - Loads target groups and briefing settings for routine briefs.
9. [`debug_prompt`](#9-debug_prompt) - Returns prompt token metrics and loaded file logs for diagnostics.
10. [`debug_memory`](#10-debug_memory) - Returns retrieved/skipped memory details for diagnostics.
11. [`debug_tools`](#11-debug_tools) - Returns tool latency and usage logs for diagnostics.
12. [`debug_request`](#12-debug_request) - Returns end-to-end timing breakdown for diagnostics.
13. [`debug_chat_brief`](#13-debug_chat_brief) - Audits whether the chat brief was built, returned by the summary tool, and visible in available trajectory telemetry.
---

## Core Database Tools

### 1. `load_current_chat_context`
*   **Description**: Retrieves the active trip context, group variables, expense lists, and participant preferences for the current Telegram chat session.
*   **When to Use**: 
    - At the start of **every** turn to enforce the whitelist authorization gate (checking if `unregistered` is true).
    - When details about the itinerary, participant dietary requirements, payment settings, or custom findings are needed.
*   **Parameters**:
    - `chat_id` (String, Required): The Telegram chat identifier (e.g., `telegram:-1003773234109`).
    - `sender_id` (String, Required): The Telegram user ID of the sender.
    - `scope` (String, Optional): Controls detail level. Allowed values:
      - `"summary"`: Compact group-aware chat brief plus group/trip metadata for low-latency casual replies.
      - `"itinerary"`: Itinerary schedule, participants, and tickets.
      - `"expenses"`: Active trip expense ledger.
      - `"profile"`: Group/trip taste preferences, participant profiles, and travel DNA.
      - `"routines"`: Scheduled briefs and target delivery info.
      - `"full"`: Entire dataset (default).
*   **Sample Call**:
    ```json
    {
      "chat_id": "telegram:-test-group",
      "sender_id": "user_1",
      "scope": "profile"
    }
    ```
*   **Returns**: A stringified JSON payload containing `group`, `trip`, `expenses`, and `current_sender_id`.
    - For `scope: "summary"`, the payload also includes `chat_brief` with active trip basics, participant display names, sender persona, group persona, conversation style, hard constraints, recent memory highlights, and a deeper-context policy.
    - The same compact brief is built in the `message_received` lifecycle hook as `auto_chat_brief` for diagnostics/prepared state. In the current OpenClaw host it is not model-visible by itself; use `load_current_chat_context` with `scope: "summary"` when the answer needs the brief in the LLM context.

---

### 2. `get_start_intro`
*   **Description**: Returns the canonical two-part `/start` introduction without mutating group or trip state.
*   **When to Use**:
    - When a user sends `/start` in a group or DM.
    - When a newly added member needs the Travel Companion feature/command intro again.
*   **Parameters**:
    - `chat_id` (String, Optional): Telegram chat identifier for group/trip-aware wording.
    - `sender_id` (String, Optional): Correlation ID for diagnostics.
*   **Returns**: JSON containing `messages` (two strings), `combined_text`, `group_title`, `active_trip_name`, and `has_active_trip`. The second message invites new users to introduce themselves with friend-level basics such as first name and travel preferences.

---

### 3. `save_current_chat_update`
*   **Description**: Patches and updates specific fields in the group settings, active trip, expenses, or traveler profiles for the current chat session.
*   **When to Use**:
    - Saving user settings or custom findings (likes/dislikes).
    - Adding/editing stops in the active trip's itinerary.
    - Adding expenses or settling balances.
    - Registering group routine brief preferences.
*   **Parameters**:
    - `chat_id` (String, Required): The Telegram chat ID.
    - `sender_id` (String, Optional): The Telegram user ID of the sender. Required to validate self-profile memory updates.
    - `patch` (Object, Required): Partial fields to update:
      - `group` (Object, Optional): Updates to group metadata (e.g. `group_title`, `authorized_admins`, `delivery`, `routine_preferences`).
      - `trip` (Object, Optional): Updates to the active trip (e.g. `trip_name`, `timezone`, `itinerary`, `destinations`, `tickets`, `status`).
      - `expenses` (Array, Optional): Entire array of expenses to set for the active trip.
      - `users` (Array, Optional): Array of user profile changes to upsert (e.g. `display_name`, `taste_profile`, `profile_variables`, `travel_dna`).
*   **Sample Call**:
    ```json
    {
      "chat_id": "telegram:1363082295",
      "sender_id": "1363082295",
      "patch": {
        "users": [
          {
            "user_id": "1363082295",
            "taste_profile": { "dining_preferences": ["vegetarian"] }
          }
        ]
      }
    }
    ```
*   **Returns**: `{ "success": true }` or throws an authorization error.

---

### 4. `convert_currency`
*   **Description**: Converts a positive amount between two 3-letter currency codes using today's pair-specific cache first, Frankfurter v2 second, and ExchangeRate-API open access as fallback.
*   **When to Use**:
    - Before saving `/addexpense` entries.
    - When `/sethomecurrency` recalculates existing expenses.
*   **Parameters**:
    - `amount` (Number/String, Required): Positive amount to convert.
    - `from_currency` (String, Required): Source 3-letter currency code.
    - `to_currency` (String, Required): Target 3-letter currency code.
    - `chat_id` (String, Optional): Correlation ID for diagnostics.
    - `sender_id` (String, Optional): Correlation ID for diagnostics.
*   **Returns**: JSON containing `converted_amount`, `fx_rate`, `fx_source`, `fx_fetched_at`, `cache_status`, `from_currency`, and `to_currency`. Same-currency conversion returns rate `1.0` and never calls the network. Different-currency conversion fails closed if today's cache is missing and both providers fail.

---

### 5. `lookup_public_city`
*   **Description**: Queries compact public city insights for a given city, including commute, scams/warnings, landmarks, food, stay areas, itinerary patterns, budget, season/weather, local tips, audience fit, and trip-length fit.
*   **When to Use**:
    - Recommending dining, hotel areas, or attractions.
    - Answering safety questions or commute logistics advice for a specific city.
*   **Parameters**:
    - `city` (String, Required): Case-insensitive city name (e.g., `"jaipur"`, `"patna"`).
    - `chat_id` (String, Optional): Correlation ID for logging.
    - `sender_id` (String, Optional): Correlation ID for logging.
*   **Sample Call**:
    ```json
    {
      "city": "jaipur",
      "chat_id": "telegram:-test-group"
    }
    ```
*   **Returns**: JSON containing `city`, `city_insights`, and `last_updated`. The returned `city_insights` object contains useful planning knowledge only; source/video/transcript metadata is not returned.

---

### 6. `propose_plan_b_intervention`
*   **Description**: Creates or suppresses a proactive backup Plan B itinerary alternative for an activity slot at risk.
*   **When to Use**:
    - During proactive disruption audits (weather alerts, transit closures, fatigue).
    - When a slot requires an alternative proposal.
*   **Parameters**:
    - `chat_id` (String, Required)
    - `sender_id` (String, Required)
    - `target_date` (String, Required): Local date in `YYYY-MM-DD`.
    - `affected_stop_id` (String, Required): ID or title of the stop at risk.
    - `risk_type` (String, Required): `"weather"`, `"closure"`, `"transit"`, `"scam"`, or `"fatigue"`.
    - `risk_level` (String, Required): `"none"`, `"low"`, `"medium"`, or `"high"`.
    - `alternatives` (Array, Optional): Ranked backup options.
*   **Sample Call**:
    ```json
    {
      "chat_id": "telegram:-test-group",
      "sender_id": "dispatcher",
      "target_date": "2026-06-11",
      "affected_stop_id": "amber_fort",
      "risk_type": "weather",
      "risk_level": "high",
      "alternatives": [{ "id": "museum_swap", "title": "City Museum" }]
    }
    ```
*   **Returns**: `{ "created": true/false, "suppressed": true/false, "intervention": {...} }`. It automatically suppresses duplicate proposals within a 12-hour window.

---

### 7. `resolve_plan_b_intervention`
*   **Description**: Resolves a proposed Plan B intervention by either accepting a backup option or dismissing it.
*   **When to Use**:
    - When a user accepts a proposed alternative using `/backupaccept`.
    - When a user dismisses a proposal using `/backupdismiss`.
*   **Parameters**:
    - `chat_id` (String, Required)
    - `sender_id` (String, Required)
    - `intervention_id` (String, Required): ID of the proposed Plan B intervention.
    - `action` (String, Required): `"accept"` or `"dismiss"`.
    - `option_number` (Integer, Optional): 1-based alternative index for accepts.
    - `reason` (String, Optional): Dismissal reasoning.
*   **Sample Call**:
    ```json
    {
      "chat_id": "telegram:-test-group",
      "sender_id": "user_1",
      "intervention_id": "pb_20260616174500",
      "action": "accept",
      "option_number": 1
    }
    ```
*   **Returns**: `{ "resolved": true, "intervention": {...}, "metrics": {...} }`. Accepts automatically swap out the original stop in the itinerary and store the original details in the backup metadata.

---

### 8. `load_scheduler_targets`
*   **Description**: Loads the centralized routine scheduler targets registry.
*   **When to Use**:
    - Executing automated briefing loops (morning brief and evening check-ins).
*   **Parameters**:
    - `chat_id` (String, Optional)
    - `sender_id` (String, Optional)
*   **Sample Call**:
    ```json
    {}
    ```
*   **Returns**: A registry document specifying target groups, active trip IDs, statuses, timezones, and routine configurations.

---

## Developer Diagnostics Tools

These tools retrieve metrics for the latest conversational request associated with the given `chat_id`:

### 9. `debug_prompt`
*   **Purpose**: Returns all prompt context sources loaded, loaded files, exact character/byte counts, token estimates, and the largest context/prompt token consumers.
*   **Parameters**: `chat_id` (String, Required).

### 10. `debug_memory`
*   **Purpose**: Returns retrieved memories, skipped memories, token sizes, and participant profile loading counters.
*   **Parameters**: `chat_id` (String, Required).

### 11. `debug_tools`
*   **Purpose**: Returns history of tool calls, execution times, success states, and final-response usage visibility.
*   **Parameters**: `chat_id` (String, Required).

### 12. `debug_request`
*   **Purpose**: Returns end-to-end request timing breakdowns (context, memory, tool, and LLM derived inference latency) and minimum-context recommendations.
*   **Parameters**: `chat_id` (String, Required).

### 13. `debug_chat_brief`
*   **Purpose**: Returns a focused audit of chat brief delivery: lifecycle `auto_chat_brief` creation, summary tool `chat_brief` availability, and whether the actual brief identity/text appears in available model-visible trajectory telemetry.
*   **Parameters**: `chat_id` (String, Required).

---

## Database Schema & Storage Policy

### Current Source Of Truth
The active runtime source of truth has transitioned from the legacy SQLite database (originally located at `data/travel_companion.db`) back to a file-based JSON database.

Runtime storage resolves from `TRAVEL_COMPANION_DATA_DIR` first. `TRAVEL_COMPANION_DB_PATH` remains a legacy compatibility fallback, where the parent directory is treated as the data directory when `TRAVEL_COMPANION_DATA_DIR` is not set.

The active JSON directories under `data/` are:
- `data/groups/`: Stores both Telegram group records and direct-message conversation records. Chat configuration, routine preferences, active trips, expenses, and chat-scoped personas live in the current chat file under `profile_variables.user_personas[user_id]`.
- `data/cities/`: Stores public travel directory structures inside `<city_name>.json` files (e.g. `jaipur.json`).
- `data/users/`: Retired legacy storage; it should stay absent after migration and must not be used by runtime code.

### Privacy Rules
Private tables must be scoped by ownership:
- user request -> current `chat_id`
- `groups.group_id = chat_id`
- `groups.active_trip_id`
- `trips.trip_id = active_trip_id AND trips.group_id = chat_id`
- child private records should be reached through the owning trip

Future private child tables should include both `group_id` and `trip_id` where practical. This makes privacy checks obvious, indexable, and testable.

Public travel data must stay separate from private trip data. Public city/place rows should never contain Telegram IDs, participant names, payment details, tickets, notes, or private itinerary state.

### Recommended V2 Normalized Schema
Keep existing tables for compatibility, then gradually move high-growth data into dedicated tables:
- `group_members(group_id, user_id, display_name, username, role, created_at, updated_at)`
- `trip_participants(group_id, trip_id, user_id, display_name, status, preferences_json, created_at, updated_at)`
- `trip_destinations(group_id, trip_id, city_name, arrival_date, departure_date, sort_order)`
- `itinerary_days(group_id, trip_id, date, timezone, summary, created_at, updated_at)`
- `itinerary_items(group_id, trip_id, date, item_id, starts_at, ends_at, title, location_name, city_name, place_id, status, notes_json)`
- `expense_splits(group_id, trip_id, expense_id, user_id, share_amount, share_currency, settled_at)`
- `packing_items(group_id, trip_id, item_id, label, assigned_to, status, category)`
- `feedback_entries(group_id, trip_id, feedback_id, user_id, target_type, target_id, rating, comment, created_at)`
- `tickets(group_id, trip_id, ticket_id, holder_user_id, provider, reference_label, starts_at, metadata_json)`
- `photos(group_id, trip_id, photo_id, captured_at, location_name, storage_ref, metadata_json)`
- `public_places(place_id, city_name, category, name, address, lat, lng, rating, review_count, price_level, tags_json, last_verified_at)`
- `public_place_sources(source_id, place_id, source_type, source_name, url, captured_at, summary, sentiment, weight)`
- `public_alerts(alert_id, city_name, category, severity, title, summary, starts_at, ends_at, source_url, captured_at)`
- `retrieval_cache(cache_key, scope, query, city_name, response_json, expires_at, created_at)`

### Retrieval Policy
Do not load the whole trip unless the user needs the whole trip. Use scoped loads:
- `summary` - compact model-visible `chat_brief` plus group/trip metadata for low-latency group-aware replies.
- `itinerary` - schedule, participants, active trip state, tickets.
- `expenses` - expenses and settlement context.
- `profile` - preferences, participants, payment preferences.
- `routines` - delivery and routine scheduling state.
- `full` - compatibility mode; use sparingly.

---

### Phase 7 Habit Loop State
Phase 7 proactive Plan B check and swap interventions live inside `trips.current_trip_state` to track proposal metrics:

```json
{
  "pending_interventions": [
    {
      "intervention_id": "pb_20260610_001",
      "type": "plan_b_swap",
      "trigger": "planbcheck",
      "affected_date": "2026-06-11",
      "affected_stop_id": "amber_fort",
      "risk_type": "weather",
      "original_stop": {},
      "alternatives": [],
      "created_at": "2026-06-10T18:30:00.000Z",
      "expires_at": "2026-06-11T12:00:00.000Z",
      "status": "proposed"
    }
  ],
  "habit_loop_metrics": {
    "proactive_interventions_total": 1,
    "plan_b_checks_total": 3,
    "plan_b_proposals_total": 1,
    "plan_b_acceptances_total": 0,
    "plan_b_dismissals_total": 0,
    "last_plan_b_check_at": "2026-06-10T18:30:00.000Z"
  }
}
```
