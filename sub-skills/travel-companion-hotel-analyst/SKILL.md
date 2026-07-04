---
name: travel-companion-hotel-analyst
description: Hotel analysis service for Travel MCP. Extracts safety indices, cleanliness, value, and hidden fees.
version: 1.0.0
---

# Hotel Analyst Service

This skill analyzes hotel review summaries, official lodging listings, and forum discussions to extract safety, cleanliness, and value ratings.

---

## When to Activate

Trigger this skill when the main intelligence orchestrator requests a lodging analysis or when a user asks for hotel reviews/comparisons.

---

## Core Analysis Areas

The agent must parse hotel content and map it to these specific indicators:

1.  **Safety & Location Convenience**:
    *   Assess if the area is safe for solo female travelers, families, or late-night arrivals.
    *   Detail accessibility to metro stations, bus stops, and main attractions.
2.  **Cleanliness & Hygiene**:
    *   Flag any repeated complaints about dirty bedsheets, mold, bugs, or plumbing issues.
3.  **Hidden Fees & Pricing Transparency**:
    *   Extract details about hidden tourist taxes, air conditioning fees, mandatory deposits, or overpriced breakfasts.
4.  **Staff Behavior & Service**:
    *   Extract general consensus on host/staff hospitality or security.

---

## Output Extraction Format

When analyzing hotel evidence, format findings into a clean lodging card:

```markdown
🏨 **[Hotel Name]** (Budget: [Low/Medium/High])
*   **Safety Rating**: [Safe / Caution] - [Reason e.g. "Located in busy lit market near metro"]
*   **Cleanliness Score**: [Excellent / Good / Poor]
*   **Key Highlights**: 
    - "Clean rooms, breakfast included"
    - "No hidden fees reported"
*   **Warnings / Drawbacks**:
    - "Stairs are steep; no elevator"
```
