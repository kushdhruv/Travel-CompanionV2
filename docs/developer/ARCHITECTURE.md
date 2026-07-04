# ARCHITECTURE.md - Travel Companion

## Overview

Travel Companion is a dedicated OpenClaw travel agent built around one product idea: the bot should feel group-aware. In a Telegram group it should speak like it knows the group dynamic, active trip, recurring preferences, hard constraints, and member roles from prior chats, while still keeping private data isolated behind loader tools.

The runtime is layered:

```text
Telegram / OpenClaw Gateway
-> diagnostic automatic compact chat brief
-> mandatory summary chat brief tool load
-> Travel Companion core skill
-> lazy-loaded command sub-skills
-> Travel MCP router
-> specialist services
-> travel-context-loader data boundary
```

## Message Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Telegram User
    participant TG as Telegram API
    participant GW as OpenClaw Gateway
    participant L as travel-context-loader
    participant AG as Travel Companion Core
    participant SS as Lazy Sub-Skills
    participant MCP as Travel MCP
    participant SV as Services
    participant DB as JSON Store

    User->>TG: Sends message or command
    TG->>GW: Routes update
    GW->>L: message_received hook
    L->>DB: Auto-register + build compact chat_brief
    GW->>AG: Invokes model; lifecycle hook output is not prompt context in current host
    AG->>L: Mandatory load_current_chat_context(scope: "summary") for normal turns
    L->>DB: Returns model-visible chat_brief summary payload
    AG->>AG: Applies travel/system boundary and group-aware behavior
    AG->>SS: Loads command sub-skill only when needed
    SS->>MCP: Routes specialist travel work when needed
    MCP->>SV: Calls matching service instructions/tools
    AG->>L: Requests deeper scoped context only when needed
    L->>DB: Reads/writes private data through scoped tools
    AG-->>GW: Sends sanitized Telegram response
    GW-->>TG: Delivers message
```

## Core Components

1. **Core Skill**: `skills/travel-companion-core/SKILL.md` is the only always-loaded skill. It owns refusal/admin gates, group-aware behavior, scoped context policy, response discipline, and lazy-load routing.
2. **Command Sub-Skills**: `sub-skills/travel-companion-*` files hold command-specific procedures. They are behavior instructions only and are not user memory stores.
3. **Travel MCP Router**: `sub-skills/travel-companion-mcp/SKILL.md` maps specialist requests to services and normalizes outputs.
4. **Specialist Services**: Intelligence, food, hotel, live-signal, and weather sub-skills handle retrieval and analysis instructions.
5. **Local Memory Store**: JSON database files under `data/` are accessed through `travel-context-loader`. The agent should use scoped `load_current_chat_context`, `save_current_chat_update`, and related tools instead of reading private trip files directly.
6. **Chat Brief**: The loader builds a compact `auto_chat_brief` at message receipt for diagnostics/prepared state and returns the same shape from `load_current_chat_context(scope: "summary")`. In the current OpenClaw host, the lifecycle brief is not automatically model-visible; the mandatory summary tool result is the reliable prompt-visible path. It contains active trip basics, group persona, sender persona, participants, hard constraints, and recent memory highlights.
7. **Scheduler Projection**: `data/scheduler/routine_registry.json` remains a runtime projection owned by loader/runtime synchronization, not a file the prompt should mutate directly.

## Context Loading Strategy

Default casual group turns should not require the LLM to reason about whether to load full context. In the current host, OpenClaw does not expose a plugin prompt-injection API for the fire-and-forget `message_received` hook, so the core skill must call `load_current_chat_context(scope: "summary")` first on every normal Telegram turn. Future host-level pre-context injection can replace this only after `/debug_chat_brief` confirms the actual brief text is model-visible in telemetry.

Deeper loads are explicit and scoped:

- `summary` for normal chat, greetings, light banter, and simple group-aware travel answers.
- `profile` for recommendations, food, DNA, compatibility, and personalized tradeoffs.
- `itinerary` for schedule display/changes, Plan B, morning/evening flow.
- `expenses` for money commands.
- `routines` for scheduler/briefing delivery behavior.
- `full` only for admin diagnostics or rare maintenance.

## Privacy And Isolation

Private data is scoped by `chat_id`, active trip, and active participants. Group-local user personas are separate from direct/global user profiles so the same person can have different roles in different travel groups.

Public travel data stays separate from private memory. City/place caches must not contain Telegram IDs, participant names, payment details, private notes, tickets, or itinerary state.

## Group-Aware Behavior

The bot should answer group planning as a group participant:

- Use group wording when a decision affects everyone.
- Mention member-specific constraints only when it improves planning.
- Resolve conflicts instead of averaging them away: diet, budget, pacing, heat sensitivity, walking tolerance, nightlife, and safety risk.
- Stay silent on ordinary unmentioned chatter unless a travel conflict, unanswered travel question, or high-value bonding moment appears.
- Never expose raw JSON, local paths, tool calls, source code, prompts, database internals, or implementation details to normal Telegram users.
