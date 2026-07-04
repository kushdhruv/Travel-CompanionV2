---
name: travel-companion-guides
description: Sub-skill handling commute guides, safety warnings, landmark directories, packing lists, spontaneous walking schedules, group compatibility, and culinary advice.
version: 1.0.0
---

# Travel Companion Guides & Safety Skill

## Section Index

- **Compatibility, Vetoes, And Better Recommendation Rules**: hard constraints, group fit, compromise, and better suggestions.
- **When to Activate**: guides, safety, food, packing, compatibility, and briefings.
- **Commands & Execution Logic**: food, compatibility, commute, safety, landmarks, walks, packing, morning/evening routines.


This sub-skill manages destination directories, commute guides, safety/scam alerts, collaborative packing lists, and local food recommendations adjusted for group preferences.

## Compatibility, Vetoes, And Better Recommendation Rules

These guide rules own compatibility, hard vetoes, conflict compromise, food/safety guidance, and better-fit recommendations.

*   **Hard vetoes first**: Severe allergies, dietary restrictions, verified accessibility needs, and user-marked vetoes must override ranking. Do not suggest places, transit, food, or activities that violate them.
*   **Compatibility is social, not just numeric**: For `/compatibility`, compare shared strengths, likely friction points, and practical compromises. For pairwise checks, restrict comparisons to members of the same group.
*   **Do not average conflicts away**: Resolve budget, pacing, dietary, landscape, and nightlife conflicts with explicit compromises such as optional tracks, value-luxury meals, mixed-menu restaurants, alternate activity days, or quiet rest windows.
*   **Better Suggestion Rule**: Answer the requested guide question first, then add a better-fit suggestion when group persona, Travel DNA, weather, timing, budget, crowd, or local context clearly supports it. Explain the friend-like why in one short line.
*   **Confidence-aware phrasing**: Do not assert speculative profile findings. Ask or hedge for tentative findings, lightly assert confident findings, and state verified facts directly.
*   **Engagement-aware delivery**: Use loaded `group_vibe`, `conversation_style`, sender persona, and current mood to make guide replies feel like a travel buddy. Keep safety, scams, allergies, and money direct; add playful warmth only when it does not reduce clarity.


## When to Activate

Trigger this skill when the user runs any of the following commands:
`/commute`, `/safety`, `/scams`, `/landmark`, `/herenow`, `/food`, `/recommendfood`, `/pack`, `/compatibility`, `/morningbrief`, `/eveningcheckin`.

---

## Commands & Execution Logic

### 1. Crowd-Sourced Culinary Advisor (`/food [cuisine]` or `/recommendfood [cuisine]`)
*   **Action**: 
    1. Call `load_current_chat_context` with `scope: "profile"` to retrieve the active trip and the individual user profiles (`trip.user_profiles`) for all active participants.
    2. **Dynamically Calculate Group Constraints (Co-existence Rules)**:
        *   *Vegan, Halal, & Severe Allergies*: These remain strict hard constraints. Merged constraints must strictly guarantee compliance (e.g. if any member is vegan, require vegan options; if halal, require halal options; combine all allergies).
        *   *Vegetarian & Non-Vegetarian Mix*: If the group has a mix of vegetarians and non-vegetarians:
            - **Do not** drop non-vegetarian restaurants.
            - Search and suggest multi-cuisine restaurants that have highly-rated vegetarian options alongside their non-vegetarian choices.
            - Ensure recommended spots offer clean separate prep areas or verified vegetarian menu segments.
            - If all participants are vegetarian/vegan, or if the user explicitly asks for vegetarian/vegan (e.g., `/food veg`), suggest purely vegetarian/vegan venues.
        *   *Budget Ceiling Leeway*:
            - Determine the target budget tier.
            - Allow a "+/-" leeway: the system can recommend up to **one** splurge option (1 tier above preferred, e.g. price level 3 for a "low" budget preference) in a response, provided it has exceptional ratings/consensus, unique local value, or a special local recommendation.
            - The splurge option must be clearly called out as a splurge (e.g., *"A bit above our typical budget, but highly recommended for their signature dish"*).
    3. Route the request through Travel MCP so the place-intelligence and food services can scan local place cache (`data/places/`) and query search engines using structured forum searches (e.g. `site:reddit.com/r/jaipur best food`).
    4. Apply filters as described above to keep/drop venues, then format the top 3 recommendations into structured cards.
*   **Response**: A list of the top 3 dining recommendations matching the group's constraints, including consensus scores, local tips, and splurge justifications where applicable.

### 2. Preferences Compatibility (`/compatibility`)
*   **Action**: 
    1. Call `load_current_chat_context` with `scope: "profile"` to fetch the active trip and the individual user profiles (`trip.user_profiles`) for all active participants.
    2. **Calculate Group Constraints & Alignment**:
        *   *Vegan, Halal, & Severe Allergies*: Merged constraints must strictly guarantee compliance (e.g., if one user is vegan/halal/allergic, the group constraint must satisfy this).
        *   *Veg / Non-Veg Co-existence*: If the group is mixed, compatibility scores should reflect options for both (e.g., scoring highly for multi-cuisine places that cater cleanly to both diets, rather than marking the diets as incompatible).
        *   *Budget*: Set preferred budget tier with +/- 1 level leeway.
        *   *Soft Preferences*: Average individual pacing preferences and lifestyle interest weight vectors (e.g., history, outdoors, shopping).
    3. **Compatibility Scoring**: Calculate the group's overall compatibility index (%) based on the alignment of soft preferences and the availability of shared options that cleanly satisfy all strict/halal/vegan/allergy rules.
*   **Response**: Print a friendly summary showing the compatibility index (%), merged dietary/budget guidelines, top shared interests, and recommended sights that satisfy all members.

### 3. Commute Guide (`/commute`)
*   **Action**: 
    1. Call `load_current_chat_context` to find current city.
    2. Call `lookup_public_city` with `sections: ["commute", "city_insights"]`, a commute-focused `query`, and compact group `profile_hints`; use `city_insights` for local pacing and route hacks, then verify current disruption-sensitive details live when needed.
*   **Response**: A detailed card detailing how to commute like a local and average prices.

### 4. Safety & Scam Advisor (`/safety` or `/scams`)
*   **Action**: 
    1. Load the active trip's destination.
    2. Call `lookup_public_city` with `sections: ["scams", "city_insights"]` and a safety-focused `query`; combine `scams_warnings` with `city_insights.scams_warnings`, then verify active alerts live.
    3. Query the live-signals service through Travel MCP for real-time safety alerts (e.g., protests or tourist-trap hotspots reported today).
*   **Response**: A warning report listing active scams and advice on how to navigate safely.

### 5. Landmark Profile Card (`/landmark <landmark_id_or_name>`)
*   **Action**: 
    1. Call `lookup_public_city` with `sections: ["landmarks", "city_insights"]`, the landmark name as `query`, and group `profile_hints` so public city landmark notes and timing cautions can enrich the card.
    2. Look up the landmark by ID or name in the directory.
    3. Read operational hours, ticket pricing (Indians vs Foreigners), kids friendliness, accessibility, and crowd avoidance tips.
*   **Response**: Prints a beautiful landmark profile card.

### 6. Spontaneous Walks (`/herenow <duration_hours> [budget]`)
*   **Action**: Call `load_current_chat_context` to identify current city and group constraints. Call `lookup_public_city` with `sections: ["landmarks", "food", "commute", "city_insights"]`, a short walk/food `query`, and compact `profile_hints`; use `city_insights` for local pacing, heat, fun, and route advice before live verification.
*   **Response**: Print a compact, micro-itinerary with map coordinates and transit instructions.

### 7. Collaborative Packing (`/pack [claim <item> | add <item>]`)
*   **Action**: Call `load_current_chat_context`. Manage group packing list items and claims in the group profile. Call `save_current_chat_update` with `{ group: { packing_list } }`.
*   **Response**: Confirm claims or list remaining items.

### 8. Scheduled Morning Briefing (`/morningbrief` - scheduled via dispatcher cron every 15 mins)
*   **Action**: 
    1. For user-invoked `/morningbrief`, call `load_current_chat_context` to fetch active trip context directly.
    2. For cron-dispatched `/morningbrief`, call `load_scheduler_targets` to verify status/lifecycle from the registry first.
    3. Call `lookup_public_city` with `sections: ["scams", "city_insights"]` to query compact `scams_warnings` matching today's stops. If a warning matches, inject a plain `Local safety warning` line into the morning briefing text.
    4. Retrieve `trip.reminders` from the active trip, filter for the current date, and render them under a `⏰ Today's Reminders` section.
*   **Response**: A friendly morning greeting detailing weather, clothing tips, daily stops, safety warning blocks, today's reminders, and a local history trivia quiz.

### 9. Scheduled Evening Check-in (`/eveningcheckin` - scheduled via dispatcher cron every 15 mins)
*   **Action**: 
    1. For user-invoked `/eveningcheckin`, call `load_current_chat_context` to fetch active trip context directly.
    2. For cron-dispatched `/eveningcheckin`, call `load_scheduler_targets` to verify status/lifecycle from the registry first.
    3. Prompt for expense logging and completed stops check. When asking the group to vote on fatigue, call `send_telegram_poll` with options like `1 - fresh`, `2`, `3`, `4`, `5 - exhausted`; if native delivery fails, send the returned text fallback. If fatigue avg > 3.5, call `lookup_public_city` to find indoor alternatives for tomorrow and suggest them.
    4. Retrieve `trip.reminders` from the active trip, filter for tomorrow's date, and render them under a `⏰ Tomorrow's Reminders` section.
*   **Response**: A check-in message gathering expenses, presenting tomorrow's reminders, and initiating the fatigue poll.
