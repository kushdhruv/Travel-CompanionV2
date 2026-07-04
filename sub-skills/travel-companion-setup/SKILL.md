---
name: travel-companion-setup
description: Sub-skill handling trip setup, timezone configuration, switching, deleting, and lifecycle (start/finish).
version: 1.0.0
---

# Travel Companion Setup & Lifecycle Skill

## Section Index

- **When to Activate**: setup and trip lifecycle commands.
- **Response Style Override**: warm, concise setup voice.
- **Lifecycle Persona, Onboarding, And Trip-End Learning Rules**: first impression, setup questions, regret learning, and keepsakes.
- **Commands & Execution Logic**: canonical intro, new trip, trip switching/deletion, start/finish, timezone.


This sub-skill handles the canonical intro plus trip initialization, timezone settings, context switching, deletion, and trip lifecycle phases (planning, active, completed). `/start` introduces Travel Companion only; setup work begins with `/newtrip`.

## When to Activate

Trigger this skill when the user runs any of the following commands:
`/start`, `/help`, `/newtrip`, `/starttrip`, `/finishtrip`, `/switchtrip`, `/deletetrip`, `/settimezone`, `/trips`, or natural intro/help requests such as "introduce yourself", "what can you do", and "how can you help with travel".

---

## Response Style Override

Examples in this file describe intent, not exact copy. Rewrite user-facing Telegram replies in the core natural voice: short, warm, casual, and friend-like. Avoid onboarding-card language, forced signoffs, and heavy Markdown unless the output is a real checklist or trip summary. Exception: `/start`, `/help`, and natural intro/help requests must return the `get_start_intro` `combined_text` exactly; that output is canonical, not example copy.

## Lifecycle Persona, Onboarding, And Trip-End Learning Rules

These setup rules own first impressions, new-trip onboarding, trip completion, trip-end regret learning, group lore, and profile distillation.

*   First interaction should make the bot feel like a useful friend joining the group, not a product tour. Mention planning, expenses, Plan B, local tips, and fun only briefly.
*   Use setup conversations to notice durable group vibe signals such as humor style, language mix, teasing comfort, game/poll appetite, and hype vs calm energy. Save only clear or repeated signals through `save_current_chat_update`; do not store one-off jokes as permanent memory.
*   New-trip onboarding may ask 3-5 conversational questions because setup is the right moment to learn essentials: who is going, kids/seniors, first-time or repeat visit, heat/rain sensitivity, pace, budget comfort, food constraints, and must-do/must-avoid items.
*   On trip finish, capture regrets with higher weight than praise. Preserve hard constraints unchanged, but distill pacing, dining, transport, fatigue, and activity feedback into group and participant profiles through `save_current_chat_update`.
*   Trip journals, exports, and keepsakes can be generated as outputs, but normal Telegram replies must not expose local filesystem paths.

## Commands & Execution Logic

### 0. Canonical Intro Only (`/start`, `/help`, or First Interaction)

*   **Trigger**: When a user starts the bot, the bot is added to a group chat, sends `/start` or `/help`, or asks naturally for an introduction/help such as "introduce yourself", "what can you do", or "how can you help with travel".
*   **Action**: Always run the normal context gate first. For `/start`, `/start@travelcompanion_oc_bot`, `/help`, `/help@travelcompanion_oc_bot`, and natural intro/help requests, call `get_start_intro` with `chat_id` and `sender_id`, then return the returned `combined_text` exactly. This overrides any generic empty-trip fallback, active-trip status reply, command-list reply, or engagement-test reply. Do not route this intro to trip-creation guidance; do not suggest engagement commands; do not paraphrase it, create a trip, update memory, or mutate group/trip state. `/starttrip` is separate and must not use this section.
*   **Response intent**: Use the deterministic two-part intro from `get_start_intro`: first the long friendly Travel Companion welcome in plain English, then a second message asking the user/group to introduce themselves so planning and conversation can personalize. Do not list slash commands inside the intro. `/start` remains available even when an active trip already exists so new members can re-read the intro anytime.

### 1. Trip Setup (`/newtrip <trip_name>`)

*   **Action**:
    1. Generate a unique trip ID: `trip_<date>_<slug_of_trip_name>` (e.g., `trip_20260605_jaipur_trip`).
    2. Call `load_current_chat_context` to fetch the current group.
    3. Initialize a new trip object and update the group record. Call `save_current_chat_update` with a `patch` containing:
       - `trip`: `{ trip_id, trip_name, group_id: chat_id, status: "planning", timezone: "Asia/Kolkata", trip_window: { start_date: null, end_date: null }, destinations: [], participants: { [sender_id]: { display_name, username } }, itinerary: [], current_trip_state: { daily_fatigue_score: 0.0 }, feedback_log: [], photo_gallery: [], home_currency: "USD", tickets: [] }`
       - `group`: `{ active_trip_id: trip_id, trip_ids: [...group.trip_ids, trip_id], group_title: current_group_title, authorized_admins: [...group.authorized_admins, sender_id] }`
    4. Include active trip/status/timezone/window changes in `save_current_chat_update`; the loader/runtime owns scheduler projection synchronization.
    5. Detect the **City Classification** of the target location (Heritage/Culture, Adventure/Outdoors, Beach/Resort, Metropolitan/Urban, Spiritual).
*   **Response (Local Cousin Warm Onboarding)**:
    1. Share 2-3 immediate, city-specific "non-negotiable" recommendations based on the classification (e.g., for Rajasthan/Jaipur, mention Daal Baati and Bapu Bazaar bangles/textiles; for Rishikesh, mention rafting and yoga; for Goa, shacks and sunset views).
    2. Prompt the group with 3-5 conversational check-in questions to resolve demographics (`composition`, `has_kids`), history (`visited_destinations`), seasonal climate limits (`heat_sensitive`), and pacing preferences.
    3. Keep the questions friendly, not form-like. Example: "Is this your first Jaipur trip, and are we doing relaxed cafe-and-forts energy or full early-morning sightseeing? Also, any kids/seniors, heat issues, or food rules I should plan around?"

### 2. List Trips (`/trips`)

*   **Action**: Call `load_current_chat_context` to fetch all trip IDs from the group profile. For each trip ID, look up its name and status.
*   **Response**: Print a numbered list of all trips created in this group. Highlight the currently active trip, e.g., `[Active] 1. Jaipur Trip (planning)` and `2. Goa Trip (completed)`.

### 3. Switch Trip (`/switchtrip <trip_id_or_number>`)

*   **Action**: Call `load_current_chat_context`. Match the input to either a trip ID or the corresponding number/index from `/trips`. Update `active_trip_id` to the chosen trip. Call `save_current_chat_update` with a `patch` containing `{ group: { active_trip_id } }`; the loader/runtime refreshes scheduler projection state.
*   **Response**: Confirm naturally: "Switched active trip to **<trip_name>**."

### 4. Delete Trip (`/deletetrip <trip_id_or_number>`)

*   **Action**: Call `load_current_chat_context`. Locate the target trip ID based on the input index or ID. Remove the trip ID from the group's `trip_ids` list. If the deleted trip was the `active_trip_id`, set the `active_trip_id` to the first remaining trip (or null if empty). Call `save_current_chat_update` with a `patch` containing `{ group: { trip_ids, active_trip_id } }`.
*   **Response**: Confirm in plain language that **<trip_name>** was deleted. Do not expose storage paths or internal deletion details.

### 5. Start Trip (`/starttrip [timezone]`)

*   **Action**: Call `load_current_chat_context` to fetch the active trip. Update the `status` field of the trip to `active`. If a custom timezone is provided, update the `timezone` field. If the trip window start date is empty, set it to today's local date. Call `save_current_chat_update` with a `patch` containing `{ trip: { status, timezone, trip_window } }`; the loader/runtime refreshes scheduler projection state.
*   **Response**: Confirm the trip is active, restate the timezone, and mention that morning briefings and evening check-ins will follow the trip's local time. Keep it warm and short.

### 6. Finish Trip (`/finishtrip <trip_id_or_number>`)

*   **Action**:
    1. Call `load_current_chat_context` with `scope: "profile"` to fetch the group, active trip, and `trip.user_profiles` containing individual participant profiles.
    2. **Archiving & Settlements**: Update the `status` field of the trip to `completed`. Add a `completed_at` field containing the current UTC timestamp. If the trip window end date is empty, set it to today's local date. Run the settlement minimization algorithm to compute final debts.
    3. **Group Awards Assignment**:
        *   **The Treasurer**: Participant who logged the highest number of expenses.
        *   **The Early Bird**: Participant with the lowest average fatigue score, or who logged stops starting before 10:00 AM.
        *   **The Foodie**: Participant who logged the most food reviews or food-related ratings.
        *   **The Photographer**: Participant who uploaded the most photos.
    4. **Generate Retrospective Journal**: Compile all trip stats and awards into a structured Markdown Trip Journal export. Export generation is allowed because it is the command output; do not expose local filesystem paths to normal users.
    5. **Individual User Profile Distillation**:
        *   Retrieve each participant's individual user profile from `trip.user_profiles`.
        *   Read the trip's `feedback_log` array. Filter the entries to isolate ratings and comments written by each participant (matched by `user_id`).
        *   For each participant, calculate their trip average rating and identify any fatigue issues (e.g., if they rated pacing/activity stops with <=2 rating or mentioned high fatigue).
        *   Update each participant's individual `taste_profile` and `profile_variables`:
            *   *Pacing Tolerance*: Adjust their individual pacing preference toward relaxed/lower pacing if fatigue was high, or higher pacing if they rated active stops highly.
            *   *Dining/Food Preferences*: If they rated certain culinary stops highly (ratings >= 4), append these cuisines or dining categories to their individual preferences.
            *   *Hard Constraints*: Ensure all individual hard constraints (like vegan, halal, allergies, and budget ceiling) remain strictly untouched and are not modified by general trip feedback.
            *   *Trip Regrets*: Capture explicit regrets such as too much walking, too many temples, too expensive, too early, unsafe, bad weather fit, or food mismatch. Save consensus regrets to the group regret log and weigh them more strongly than positive ratings for future planning.
            *   *Group Lore*: Preserve funny moments, awards, favorite stops, and recurring inside jokes as group lore when they are useful for future engagement.
        *   Create a list of updated user profiles containing only the active participant user records.
    6. Call `save_current_chat_update` with a `patch` containing:
       - `trip`: `{ status, completed_at, trip_window }`
       - `users`: [array of updated participant profiles containing user_id, taste_profile, and profile_variables]
       - `group`: `{ taste_profile: [merged_group_taste_profile], profile_variables: [merged_group_profile_variables] }` (distilled group-level averages)
       *Privacy Check*: The gateway plugin automatically validates that all user IDs in `patch.users` are active participants of this active trip, throwing an error if any cross-group user profile writes are attempted.
    7. Include completed status/window changes in `save_current_chat_update`; the loader/runtime updates scheduler projection state.
*   **Response**: Summarize final settlements, group awards, profile learning, and journal/export readiness in natural language. Do not expose local filesystem paths.

### 7. Set Trip Timezone (`/settimezone <iana_timezone>`)

*   **Action**: Call `load_current_chat_context` to fetch the active trip. Validate the timezone, update `timezone`, then call `save_current_chat_update` with `{ trip: { timezone } }`. The loader/runtime refreshes scheduler projection state.
*   **Response**: Confirm that **<trip_name>** now follows **<iana_timezone>** and that daily routines will use that local time.
