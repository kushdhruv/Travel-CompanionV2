---
name: travel-companion-live-signals
description: Live signals service for Travel MCP. Parses real-time weather alerts, closures, scams, and transport updates.
version: 1.0.0
---

# Live Signals Service

This skill monitors live feeds, transit bulletins, and recent social media searches to detect current-day disruptions.

---

## When to Activate

Trigger this skill during morning briefings or when checking warnings via the `/safety` command or before planning commutes.

---

## Core Analysis Areas

1.  **Weather Disruptions**:
    *   Identify flooding, water logging, extreme heat, or heavy rains affecting outdoor monuments.
2.  **Transport Disruptions**:
    *   Monitor strikes, metro delays, road closures, or bus route changes.
3.  **Active Scam Traps**:
    *   Detect if tourist emporiums or unofficial guide traps are highly active at specific sites (e.g. guide scams at the fort gates today).
4.  **Operational Closures**:
    *   Flag if a monument or park is temporarily closed for repairs, VIP visits, or holidays.

---

## Output Extraction Format

If an active warning or closure is detected:

```markdown
🚨 **Live Disruption Warning**
*   **Target Landmark/Transit**: [Landmark Name]
*   **Disruption Type**: [Closure / Scam / Weather / Transit]
*   **Description**: [Brief summary of the issue]
*   **Action Recommended**: [e.g., "Swap for indoor museum today" or "Use alternative gate entrance"]
```

## Phase 7 Plan B Signal Contract

When invoked by `/backupcheck`, return structured signals that the orchestrator can compare against scheduled itinerary stops:

```json
{
  "type": "plan_b_signal",
  "target_date": "YYYY-MM-DD",
  "city": "city name",
  "risk_level": "none | low | medium | high",
  "signals": [
    {
      "risk_type": "weather | closure | transit | scam | fatigue",
      "severity": "low | medium | high",
      "affected_stop_hint": "landmark or area name",
      "time_window": "morning | afternoon | evening | all_day",
      "summary": "short user-facing reason",
      "recommended_action": "keep | monitor | swap"
    }
  ]
}
```

Rules:

* Return `risk_level: "none"` when there is no material action to take.
* Prefer fewer, higher-confidence signals. Do not trigger proactive swaps for weak or speculative chatter.
* A `high` weather, closure, or transit signal should be enough for the orchestrator to create a pending Plan B intervention.
* Scam signals should usually produce a warning card, not an itinerary swap, unless the stop is unsafe or inaccessible.
