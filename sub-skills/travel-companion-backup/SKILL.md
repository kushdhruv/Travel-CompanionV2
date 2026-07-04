---
name: travel-companion-backup
description: Sub-skill handling proactive weather and disruption monitoring, Plan B recommendations, swap acceptance, and dismissals.
version: 1.0.0
---

# Travel Companion Backup Skill

This sub-skill implements the proactive Plan B weather and disruption recovery system.

## Plan B Proactivity, Restraint, And Learning Rules

These backup rules own proactive disruption recovery, profile-fit alternatives, proposal restraint, and dismissal learning.

* Proactive Plan B should feel like a helpful travel buddy protecting the day, not an alarm system. Explain the risk, the practical swap, and why the alternative preserves the group's vibe.
* Use group persona and profile fit when ranking alternatives: walking tolerance, heat/rain sensitivity, kids/seniors, budget comfort, food constraints, social battery, and active regrets.
* Respect restraint. If a proposal is suppressed, recently dismissed, or similar to a rejected suggestion, stay quiet unless severity increases.
* Learn from dismissals. A dismissal reason should reduce future aggressiveness for similar risk, stop type, timing, or group mood.

## When to Activate

Trigger this skill when the user runs any of the following commands:
`/backup`, `/backupcheck`, `/backupaccept`, `/backupdismiss`.

## Commands & Execution Logic

### 1. Weather Disruption Recovery (`/backup`)

* **Action**:
  1. Call `load_current_chat_context` with `scope: "itinerary"` to identify the active trip, current city, scheduled stops, and group profile hints.
  2. If no active trip or city can be derived, ask for the destination or current stop instead of guessing.
  3. Call `lookup_public_city` with `sections: ["landmarks", "food", "city_insights"]`, a profile-aware backup `query`, and compact `profile_hints`. Use public city warnings and pacing notes to identify weatherproof or indoor alternatives near the current scheduled stop.
  4. Suggest a backup option to bypass rain, flooding, extreme midday heat, closure, or disruption.
* **Response**: Propose 2-3 alternatives and explain which one best preserves the group vibe. Prompt the user to apply a swap only when an active itinerary exists.

### 2. Proactive Backup Monitor (`/backupcheck [today|tomorrow]`)

* **Purpose**: This turns backup planning from a reactive command into a proactive trip-saving intervention.
* **Action**:
  1. Call `load_current_chat_context` with `scope: "itinerary"` and require an active trip.
  2. Select the itinerary day for `today` or `tomorrow` in the trip's local timezone. If no argument is supplied, cron/routine usage defaults to `tomorrow` and manual usage defaults to `today`.
  3. Identify outdoor, heat-sensitive, weather-sensitive, long-walking, and closure-prone stops from title, tags, notes, location type, and city directory metadata.
  4. Route weather and disruption checks through Travel MCP so `weather` and `travel-companion-live-signals` can return forecast, closure, transit, and scam signals.
  5. If no material disruption is detected, record a lightweight `plan_b_checks` entry in `current_trip_state.habit_loop_metrics` with `trigger: "planbcheck"` and `outcome: "no_action"`.
  6. If risk is detected, call `lookup_public_city` with `sections: ["landmarks", "food", "city_insights"]`, a risk-specific `query`, and compact group `profile_hints`. Rank options by profile fit, public city pacing/warning fit, distance, opening confidence, budget fit, dietary/family suitability, and whether they preserve the day's pacing.
  7. Call `propose_plan_b_intervention` with the current chat, target date, affected stop, risk type, risk level, trigger, summary, original stop, and ranked alternatives. This tool owns duplicate suppression, pending intervention state, and habit-loop metrics.
  8. If the tool returns `suppressed: true`, do not send a new proposal. Continue the normal briefing/check-in quietly.
  9. If the tool returns `created: true`, format the returned intervention into a concise user-facing proposal.
* **Response**: Send a concise intervention card with the risk, affected stop, top 2-3 alternatives, and a direct prompt: `Reply /backupaccept <intervention_id> <option_number> to swap.`
* **Cron Behavior**: Morning briefing dispatchers may call `/backupcheck today`. Evening check-ins may call `/backupcheck tomorrow`. Do not send repeated proposals for the same stop and risk within 12 hours unless the risk severity increases.

### 3. Accept Backup Swap (`/backupaccept <intervention_id> <option_number>`)

* **Purpose**: Close the habit loop by measuring whether proactive suggestions were useful enough for the group to accept.
* **Action**:
  1. Call `load_current_chat_context` with `scope: "itinerary"`.
  2. Call `resolve_plan_b_intervention` with `action: "accept"` and the selected option number. The tool validates ownership, expiry, option bounds, itinerary replacement, and habit-loop metrics.
* **Response**: Confirm the swap in plain travel language, restate the new stop/time, and invite the group to adjust if needed.

### 4. Dismiss Backup Swap (`/backupdismiss <intervention_id> [reason]`)

* **Purpose**: Prevent noisy proactive behavior and learn when the group prefers to keep the original plan.
* **Action**:
  1. Call `resolve_plan_b_intervention` with `action: "dismiss"` and the optional reason. The tool validates ownership and updates dismissal metrics.
  2. Use the dismissal reason to reduce future proposal aggressiveness for similar stop/risk combinations.
* **Response**: Acknowledge that the original plan is staying in place and offer `/backup` if they want alternatives later.