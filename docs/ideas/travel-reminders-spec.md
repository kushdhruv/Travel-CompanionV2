# Travel Companion Reminders Specification

## Problem Statement
How might we design a real-time travel reminder system for groups that integrates natively with the OpenClaw gateway's cron scheduler to ensure flight, transit, and packing alarms fire seamlessly without cluttering the chat or increasing host execution risks?

## Recommended Direction
Implement a lazy-loaded sub-skill `travel-companion-reminders` that wraps OpenClaw's native `cron` tool. When a user registers a reminder (e.g. flight timings), the agent schedules a wake-up event on the gateway and mirrors the reminder details inside the active trip database record.

During daily morning briefings and evening check-ins, the agent lists the day's upcoming reminders. Additionally, if the reminder is tagged as a flight or transit segment, it automatically synchronizes with the active day's itinerary stops. When the alarm triggers, the agent evaluates local live signals (weather, closures, transit alerts), overlays warning cards directly onto the notification, and generates a corresponding spoken audio voice note.

---

## Audio Reminder Implementation Details
Based on the `/grill-me` session, the audio reminders will be delivered with the following design:
1.  **Speech Provider**: Use Microsoft Edge neural TTS via `node-edge-tts` (provider alias `edge`). This is a public, free, best-effort service requiring no API keys.
2.  **Voice Profile**: Natural Indian English voice (`en-IN-NeerjaNeural`).
3.  **Delivery Format**: Both the formatted text warning card and the spoken audio voice note are sent in the same group chat turn when the reminder triggers.
4.  **Configuration**: Dynamically pass the provider (`edge`) and voice (`en-IN-NeerjaNeural`) directly into the text using inline TTS overrides `[[tts:provider=edge voice=en-IN-NeerjaNeural]]` when executing the `tts` tool call (ensuring self-contained execution without modifying global settings).

---

## Key Assumptions to Validate
- [ ] **Gateway Cron Dispatch**: Confirm that the gateway can invoke the `travel-companion` agent's wake event on the Telegram channel at the precise scheduled time.
- [ ] **Timezone Translation**: Verify that natural language entries (e.g., "3pm") translate correctly to UTC cron triggers using the trip's destination timezone.
- [ ] **Live Signals Latency**: Ensure that querying the `live-signals` sub-skill at alarm execution time does not cause timeout failures or delay the delivery of the notification.

---

## MVP Scope

### In-Scope
- **Natural Language Parsing**: Support flexible entries like "tomorrow at 3pm" or "in 2 hours" for `/remind`.
- **Gateway Cron Integration**: Call `cron` tool `action: "add"` to register wake-up alarms on the host.
- **Group Mirroring**: Save scheduled reminders under `trip.reminders` inside the group profile.
- **Commands**:
  - `/remind <time> [date] <message>`: Schedule a reminder.
  - `/reminders`: List upcoming reminders.
  - `/rmreminder <reminder_id>`: Cancel a reminder.
- **Briefing Integration**: Display reminders in `/morningbrief` (today's) and `/eveningcheckin` (tomorrow's).
- **Disruption Overlay**: Query `live-signals` and `weather` when the alarm triggers to append active warnings.
- **Audio Delivery**: Convert the final reminder text card into a spoken voice note using the `tts` tool with `edge` + `en-IN-NeerjaNeural` parameters and dispatch it to the group.

### Out-of-Scope (Not Doing)
- **Voice Call Broadcasting**: Dynamically joining/initiating Telegram group voice calls.
- **Private DM Routing**: Alerting individual members privately.
- **Arbitrary Host Cron Execution**: Letting the agent schedule shell commands.

---

## Open Questions
- What fallback behavior should execute if a user schedules a reminder for a time that has already passed? (Recommendation: Warn the user immediately and reject creation).
