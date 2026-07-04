---
name: travel-companion-reminders
description: Sub-skill handling flight, transit, packing, and trip-event reminders using the native OpenClaw cron tool.
version: 1.0.0
---

# Travel Companion Reminders Skill

## Section Index

- **When to Activate**: remind, reminders, and rmreminder commands.
- **Response Style Override**: clear, direct warning card layouts.
- **Commands & Execution Logic**: /remind, /reminders, /rmreminder.

---

## When to Activate

Trigger this skill when the user runs any of the following commands:
`/remind`, `/reminders`, `/rmreminder`.

---

## Response Style Override

Reminder notifications and alerts must be extremely clear and direct because timing is critical. Keep messages concise. Bold only times, flight numbers/details, dates, and warning labels. Do not use generic placeholders or code blocks in the final Telegram messages.

---

## Commands & Execution Logic

### 1. Schedule Travel Reminder (`/remind <time> [date] <message>`)
*   **Action**:
    1.  Call `load_current_chat_context` with `scope: "itinerary"` to fetch the active trip, its timezone (`trip.timezone`), and current itinerary days.
    2.  **Date/Time Validation**:
        *   Parse the input `<time>` (supporting flexible formats like `3pm`, `14:30`, or relative times like `in 2 hours`) and optional `[date]` (YYYY-MM-DD, defaulting to today's date in the trip's destination timezone).
        *   If the resolved time is in the past, reject the command immediately: *"⚠️ Cannot set reminders for past times."*
        *   Convert the validated local date and time into a UTC ISO timestamp (e.g. `2026-07-02T09:00:00.000Z`).
    3.  **Cron Tool Execution**:
        *   Generate a unique `reminder_id` (e.g., `rem_<timestamp>`).
        *   Call the `cron` tool with `action: "add"` and the following `job` payload:
            ```json
            {
              "id": "<reminder_id>",
              "name": "Travel Reminder: <message>",
              "schedule": {
                "kind": "at",
                "expr": "<utc_iso_timestamp>"
              },
              "delivery": {
                "mode": "announce",
                "channel": "telegram",
                "to": "<chat_id>"
              },
              "payload": {
                "kind": "systemEvent",
                "text": "⏰ **Travel Companion Alert!**\nYour scheduled reminder is due:\n• **Event**: <message>\n• **Scheduled Time**: <time> (<date>)"
              }
            }
            ```
    4.  **Database Mirroring**:
        *   Create a reminder object containing `reminder_id`, `message`, `date`, `local_time`, and `notified: false`.
        *   Append the object to the `trip.reminders` array in the database.
        *   Call `save_current_chat_update` with a `patch` updating the `trip` record.
*   **Response**: "⏰ **Reminder Set!** I will alert the group here at **<time>** on **<date>** for: *<message>*."

### 2. View Active Reminders (`/reminders`)
*   **Action**:
    1.  Call `load_current_chat_context` with `scope: "itinerary"` to load the active trip and `trip.reminders`.
    2.  Retrieve the active cron job list from the gateway by calling the `cron` tool with `action: "list"`.
    3.  Filter `trip.reminders` to include only those that are present in the active cron list and scheduled in the future.
*   **Response**: Renders a clean list of all upcoming reminders:
    *   "⏰ **Upcoming Trip Reminders**:"
    *   "• **[<reminder_id>]** <date> @ <local_time> — *<message>*"
    *   If no reminders are set, suggest how to add one: *"No upcoming reminders. Use `/remind <time> [date] <message>` to schedule one!"*

### 3. Cancel Active Reminder (`/rmreminder <reminder_id>`)
*   **Action**:
    1.  Call `load_current_chat_context` with `scope: "itinerary"` to fetch the active trip.
    2.  Verify the `<reminder_id>` exists in the `trip.reminders` array. If not found, stop and notify the user.
    3.  Call the `cron` tool with `action: "remove"` and `id: "<reminder_id>"` to delete the wake-up alarm from the gateway.
    4.  Filter the matching reminder object out of the `trip.reminders` array.
    5.  Call `save_current_chat_update` with a `patch` updating the `trip` record.
*   **Response**: "🗑️ **Reminder Removed!** Canceled the alert for **<reminder_id>**."

### 4. Alarm Wake-Up / Trigger Flow
When the gateway invokes the agent via a cron reminder wake-up event (detected by the `⏰ **Travel Companion Alert!**` system message):
*   **Action**:
    1.  **Check Local Disruptions**: Call `load_current_chat_context` with `scope: "itinerary"` to get the current destination city. Query the `live-signals` sub-skill and `weather` sub-skill to check if there are active travel warnings, traffic delays, or severe weather alerts for that location.
    2.  **Compose Notification**: Format a text alert detailing the reminder message. If any active disruptions are detected, append them to the text block (e.g. *"⚠️ Traffic alert: Heavy congestion on route. Suggest departing 30 minutes earlier!"*).
    3.  **Generate Audio Announcement**: Call the `tts` tool to convert the text notification into a spoken voice note. Use the following format for the speech text:
        `[[tts:provider=edge voice=en-IN-NeerjaNeural]] Attention please. This is a reminder for your upcoming event: <message>. <any appended disruption warnings>.`
    4.  **Deliver Both**: Output the text notification card containing the formatted message. The gateway will automatically attach the spoken voice note generated by the `tts` tool to the response.
    5.  **Fallback Strategy**: If the public Microsoft Edge TTS API fails or is rate-limited (e.g. the `tts` tool call throws an error or fails to return an `audioPath`), catch the error and execute a quiet fallback: send the text-only reminder notification card without the voice note, adding a small footnote warning at the bottom (e.g., *"*(Voice alert unavailable)*"*).
*   **Response**: A text warning card containing the reminder message, along with the attached Indian English voice note (or text-only with footnote if TTS fails).
