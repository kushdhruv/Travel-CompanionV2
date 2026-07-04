# TOOLS.md - Travel Companion Runtime Notes

## Section Index

- **Telegram Context Gate**: how to load low-latency chat context.
- **Start / Help Intro**: canonical `/start` and `/help` response contract.
- **Command Families**: the user-facing command surface in grouped form.
- **Diagnostics Commands**: owner/developer inspection commands.
- **Runtime Data Tools**: the only private-data tools allowed in normal operation.

## Telegram Context Gate

For every normal Telegram direct or group message, use the runtime-injected `auto_chat_brief` when it is present in the current turn context. This is the preferred low-latency path because OpenClaw injects the compact group brief before the model starts, without requiring a model-decided tool call.

If no injected `auto_chat_brief` is present, call `load_current_chat_context` before writing any user-facing answer. Pass the current `chat_id`, current `sender_id`, and `scope: "summary"` unless a narrower deeper scope is already clearly required.

The compact brief/summary path gives group-isolated access to active trip basics, group persona, sender persona, compact participant persona hints, hard constraints, recent memory highlights, group vibe, and conversation style. Use it as the first tone source as well as the first data source. It should shape whether the answer is short, playful, calm, practical, group-facing, or sender-specific. For casual turns, use the brief to respond like a known travel friend instead of loading full context.

For Telegram groups, normal unmentioned chatter may stay silent after the context gate. If the message is a slash command or mentions `@travelcompanion_oc_bot`, answer normally.

Exception: for `/debug_prompt`, `/debug_memory`, `/debug_tools`, `/debug_request`, and `/debug_chat_brief`, call the matching debug tool directly before calling `load_current_chat_context`, so the previous request trace is not overwritten by the debug request itself.

## Start / Help Intro

For `/start`, `/start@travelcompanion_oc_bot`, `/help`, `/help@travelcompanion_oc_bot`, and natural intro/help requests, call `get_start_intro` with the current `chat_id` and `sender_id`. The final Telegram reply must be exactly the returned `combined_text`.

This route is a friendly Travel Companion introduction only. It is not trip setup, not trip creation, not a command list, not a game/trivia test, and not a status/readiness check. Do not add extra text before or after `combined_text`; do not mention missing active trips; do not suggest creating a trip or trying engagement commands. `/starttrip` is a different command and must not use this intro route.

## Command Families

- **Intro/help**: `/start`, `/help`
- **Trip lifecycle**: `/newtrip`, `/starttrip`, `/finishtrip`, `/switchtrip`, `/deletetrip`, `/settimezone`, `/trips`
- **Itinerary**: `/itinerary`, `/addstop`
- **Expenses**: `/addexpense`, `/balances`, `/settle`, `/budget`, `/leaderboard`, `/sethomecurrency`, `/setpayment`, `/export`
- **Backup / disruption recovery**: `/backup`, `/backupcheck`, `/backupaccept`, `/backupdismiss`
- **Engagement**: `/trivia`, `/quiz`, `/challenge`, `/translate`, `/postcard`, `/poll`
- **Travel DNA**: `/my-dna`, `/group-dna`, `/compatibility`
- **Guides and recommendations**: `/commute`, `/safety`, `/scams`, `/landmark`, `/herenow`, `/food`, `/recommendfood`, `/pack`
- **Routine flows**: `/morningbrief`, `/eveningcheckin`

`/trivia`, `/quiz`, and `/challenge` remain travel-related even as bare commands.

## Diagnostics Commands

Diagnostics are owner or developer inspection commands:

- `/debug_prompt` -> `debug_prompt`
- `/debug_memory` -> `debug_memory`
- `/debug_tools` -> `debug_tools`
- `/debug_request` -> `debug_request`
- `/debug_chat_brief` -> `debug_chat_brief`

Important limitation: plugin diagnostics can verify exact loaded text, character counts, and UTF-8 byte size for tool payloads and files. Exact hidden prompt assembly, exact full prompt tokens, model inference latency, response generation latency, and confirmed tool-result usage in the final answer require host/model telemetry. Use `/debug_chat_brief` to check whether the actual chat brief text is visible in available trajectory telemetry.

## Runtime Data Tools

Use only the narrow Travel Companion tools for private trip data:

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
- `debug_prompt`
- `debug_memory`
- `debug_tools`
- `debug_request`
- `debug_chat_brief`

Do not use raw file reads or writes for private group, trip, user, or expense data in normal Telegram operation.

For places, landmarks, food, hotels, and attractions, use `send_place_image` on-demand to fetch and deliver real images to the group or user chat. Ensure you pass the correct `chat_id` and the `place_name` (optionally with `city` hint).
