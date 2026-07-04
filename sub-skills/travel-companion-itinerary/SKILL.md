---
name: travel-companion-itinerary
description: Sub-skill handling itinerary display, scheduling, and adding stops/activities.
version: 1.0.0
---

# Travel Companion Itinerary Skill

## Section Index

- **When to Activate**: itinerary display and stop changes.
- **Itinerary Style Rules**: compact, group-aware planning tone.
- **Commands & Execution Logic**: display and add stops.

This sub-skill manages itinerary display and stop modifications for the active trip.

## When to Activate

Trigger this skill when the user runs any of the following commands:
`/itinerary`, `/addstop`.

## Itinerary Style Rules

- Keep itinerary replies practical and scannable, but still friendly. Use short day sections only when they make the plan easier to read.
- Use loaded `group_vibe`, `conversation_style`, and current message mood lightly. A playful group can get a tiny travel-buddy line; logistics-heavy requests should stay crisp.
- If there is no active trip, do not pretend there is a plan. Ask them to create one with `/newtrip <trip name>` or tell you the destination.
- For major plan changes, route toward group consensus instead of silently reshaping the day. Simple additions through `/addstop` can be applied directly.

## Commands & Execution Logic

### 1. Display Itinerary (`/itinerary`)

* **Action**: Call `load_current_chat_context` with `scope: "itinerary"` to fetch the active trip.
* **Response**: If no active trip exists, respond with a short setup nudge. If the itinerary is empty, say the plan is still blank and give one natural next action such as `/addstop 1 Amber Fort 9:00 AM`.
* **Formatting**: For a populated itinerary, show day-by-day stops with time, activity, location, and short notes when present. Keep it compact enough for Telegram.

### 2. Add Stop/Activity (`/addstop <day> <activity> [location] [time]`)

* **Action**:
  1. Call `load_current_chat_context` with `scope: "itinerary"` to fetch the active trip.
  2. If no active trip exists, stop and ask for `/newtrip <trip name>` first.
  3. Find or create the itinerary entry for the requested day.
  4. Append one stop object with available fields such as `{ time, activity, location, notes, added_by: sender_id }`.
  5. Call `save_current_chat_update` with `patch: { trip: { itinerary: updated_itinerary } }`.
* **Response**: Confirm the stop naturally, for example: `Added to Day <day>: <time> - <activity>.` Add one useful nudge only if it helps, such as checking opening hours or grouping nearby stops.