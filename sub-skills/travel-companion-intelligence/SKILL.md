---
name: travel-companion-intelligence
description: Place Intelligence service for Travel MCP. Fetches, dedupes, ranks, and caches recommendation results.
version: 1.0.0
---

# Place Intelligence Service

## Section Index

- **When to Activate**: place, hotel, restaurant, sight, warning, and scam discovery.
- **Normalized Place Schema**: required place record shape.
- **Core Execution Logic**: cache/live merge, retrieval config, source trust, filtering, ranking, and response generation.
- **Profile Fit, Regret, And Travel DNA Ranking Rules**: group/persona/DNA/regret inputs applied before scoring.


This skill coordinates place queries across official, discussion, and social channels, computes consensus and confidence scores, and caches results to optimize performance.

---

## When to Activate

Trigger this skill when the travel-companion agent needs to search, rank, or recommend hotels, restaurants, monuments, or local sights, or when it needs to inspect warnings and scams.

---

## Normalized Place Schema

Every place, dining spot, or hotel recommended by the pipeline must map into this schema when saved to `data/places/<city>.json` or `data/hotels/<city>.json`:

```json
{
  "id": "stop_rawat_jaipur",
  "name": "Rawat Mishthan Bhandar",
  "category": "dining", // dining, lodging, landmark, transit
  "city": "jaipur",
  "address": "Sindhi Camp, Jaipur",
  "geo": {
    "lat": 26.9224,
    "lng": 75.7998
  },
  "rating": 4.7,
  "review_count": 450,
  "price_level": 1, // 1 to 4 (low to ultra-luxury)
  "tags": ["street-food", "sweets", "popular"],
  "dietary_fit": "vegetarian", // veg, vegan, non-veg
  "family_fit": true,
  "hours": "06:00 AM - 10:30 PM",
  "warnings": [
    "Extremely crowded during breakfast, buy coupons first."
  ],
  "freshness_score": 0.95,
  "trust_score": 0.88,
  "confidence_score": 0.91,
  "evidence": [
    {
      "source_type": "discussion",
      "source_name": "reddit.com/r/jaipur",
      "url": "https://reddit.com/r/jaipur/comments/123",
      "captured_at": "2026-06-05T12:00:00Z",
      "summary": "Onion kachori is heavily spiced but a must-try. Buy coupons first.",
      "sentiment": "positive",
      "weight": 0.6
    }
  ]
}
```

---

## Core Execution Logic

### 1. Cache Inspection & Intelligent Live Merging
*   **Public City Insights First**: For destination-specific planning, load current chat context with `scope: "profile"`, derive compact group hints, then call `lookup_public_city` before live search. Pass `sections` for the needed public city data, a user-intent `query`, and `profile_hints` so `city_insights` returns only the most relevant public city insights for the group's budget, pace, traveler type, food constraints, weather sensitivity, kids/seniors, and mobility needs.
*   **Search Cache (`data/search-cache/`)**: Before making a web search, compute the MD5 hash of the query and look up `data/search-cache/<query_hash>.json`. Check if the file exists and is younger than its TTL (defined in `config/retrieval.json` under `freshness_decay_windows`). Respect `config/retrieval.json` search limits when choosing how many sources to inspect.
*   **Intelligent Combination (Never Skip Live Checks)**: Even if a valid cache or public city guide/database record exists under `lookup_public_city`, **do not skip the live retrieval process**. Instead, always perform real-time verification to search for active alerts, closures, current crowd levels, transit disruptions, or seasonal relevance (e.g., matching the user's specific urgency, preference details, or the current time of day).
*   **Merge and Cross-Reference**: Use the public database/cache as the baseline source for static details (like descriptions, history, address, and base ticket prices) and intelligently merge it with fresh live findings (like weather events, temporary closures, social/Reddit reviews from this week, or active scam hotspots). Resolve conflicts in favor of the fresh live data when urgency or disruption conditions exist.

### 2. Extensible Multi-Source Retrieval Strategy (Adapter Registry)

To ensure maximum discovery power, the engine uses a **Multi-Source Fetcher Registry**. It combines open-ended web exploration with precise structured database verification. The agent's research scope must not be restricted to APIs only; broad searches remain active.

*   **`BroadSearchAdapter` (Primary Discovery - Unrestricted)**: Explores TripAdvisor, Reddit, travel forums, and general search engine listings to identify popular venues, local reviews, and user recommendations.
*   **`WikidataAdapter`**: Performs entity resolution by matching found venues or search queries to their universal Wikidata Q-IDs. Retrieves exact coordinates, official Wikimedia Commons images, structural classifications (castle, temple, park), and multi-language labels.
*   **`OpenTripMapAdapter`**: Retrieves tourist attraction coordinates, OTM grades/ratings (1 to 3 stars), and categories (e.g., `historic_architecture`, `museums`).
*   **`WikipediaAdapter`**: Queries the MediaWiki Summary API to extract historical introduction summaries and narrative text segments for trivia generation.
*   **`OpenStreetMapAdapter` (Overpass API)**: Verifies transit proximity, accessibility, opening hours, and tags indicating dietary compliance (e.g., `diet:vegetarian=yes`, `diet:vegan=yes`, `diet:halal=yes`).
*   **`ExtensibleBlogAdapter` (Future-Proofed)**: A standardized interface designed to ingest scraped text from local travel blogs, YouTube vlog transcript summaries, and review sites to extract sentiment and hidden recommendations.
*   **`YouTubeVlogTranscriptAdapter` (Public Local Experience Layer)**: Ingests admin-curated public YouTube travel vlog transcripts into `data/cities/<city>.json` as compact `city_insights`. Use `lookup_public_city` with a compact `query`, `sections: ["city_insights", ...]`, and `profile_hints` so the runtime returns compact `city_insights` rather than flooding normal replies with the full city file. Use these insights for richer local planning context such as budget routes, family pacing, friends-trip flow, local creator ground reality, high-budget options, risky/mistake-heavy warnings, timing choices, and experience summaries. Treat public city insights as experiential evidence, not live truth; always verify current closures, prices, weather, transport disruptions, and safety alerts before making time-sensitive recommendations.
*   **`GooglePlacesAdapter`**: Integrates Google Reviews and rating consensus using either structured search scrapers or Google Places API (when enabled/available).

### 2.3 Parallel Google Reviews & Open Portal Merging
*   **Dual-Path Sourcing**: The place intelligence pipeline executes queries in parallel (or sequential stages within the search exploration flow) against both Google Maps reviews (using keyless structured searches `site:google.com/maps/place <landmark> reviews` or unblocked scrapers) and open portals (TripAdvisor, Reddit, forums, or travel blogs).
*   **Data Merging & Consensus**:
    - **Ratings Consensus**: Combine rating values from Google (e.g., 4.7/5 from Google Maps) and open portals (e.g., 4.5/5 from TripAdvisor) into a single unified rating using a review-count weighted average or simple consensus rating.
    - **Review Count Compilation**: Sum the review counts (or log-scaled counts) to establish the volume factor of consensus scoring.
    - **Text Snippets & Highlights**: Extract distinct review highlights from both sources (e.g. food quality details from open travel blogs and raw crowd ratings from Google reviews) to construct a comprehensive "evidence" profile.
    - **Scraper Resiliency**: If keyless Google Maps scraping fails or is blocked by anti-bot checks, the pipeline continues using open portal results and other active search findings to build the recommendation, without failing the overall query.

### 2.4 Dynamic Official Domain Discovery & Prioritized Domain Routing
*   **Dynamic Discovery Heuristic**: Rather than restricting searches or official source checks to a static list, the engine dynamically discovers and tags official city, state, and national tourism websites on the fly during web search exploration.
    - Match domain name suffix patterns: any site ending in `.gov`, `.gov.*` (e.g., `.gov.in`, `.gov.uk`), `.nic.in`, `.go.jp`, etc.
    - Match search query patterns: during discovery, search for `"official tourism board <city>"` or `"official city tourism website <city>"` to dynamically identify specific non-standard official portal domain names (e.g., `nyctourism.com`, `visitbritain.com`).
*   **Trust Weight Boosters (Non-Restrictive)**:
    - If a search result domain is dynamically discovered to be an official tourism portal, apply the highest trust weight boost of **+0.3** to its evidence score.
    - If a search result domain matches one of the user-prioritized travel source categories (e.g., `lonelyplanet.com`, `eater.com`, `nomadicmatt.com`, etc., as configured in `config/source-domains.json`), apply the corresponding trust weight boost (e.g., **+0.2** for general guides, **+0.2** for budget backpacking, **+0.25** for food experiences, **+0.1** for travel hacking/lifestyle/family).
    - **No Restrictive Filtering**: Never filter out results simply because they do not match these prioritized domains. All high-quality travel blogs or websites found during unrestricted broad search remain valid and are scored with standard baseline trust weights.
*   **City-Specific Seed Hints**: When the destination city exists in `config/city-source-overrides.json`, use its `primary` domains and `scam_check_query` as early retrieval hints for local source discovery and tourist-trap checks. These hints are not exhaustive and must not suppress dynamic official-domain discovery, broad search, or current live checks.

### 2.0 OpenClaw Search Visibility Rule
*   **Use visible runtime retrieval**: When live web evidence is needed, use the configured OpenClaw web search/fetch path directly so the session/trajectory UI records the search and fetch tool calls. Do not replace live retrieval with hidden prompt-only claims or untracked internal reasoning.
*   **User-facing sanitization**: The Telegram response must cite visible source names or say "I checked current travel information" without exposing internal provider/tool names such as `web_search`, DuckDuckGo, MCP, scraper, or raw URLs unless the admin explicitly asks for diagnostics.
### 2.1 Retrieval Tool Selection
*   **Search Discovery Is Normal**: For broad travel discovery questions such as "find hotels near X", "best restaurants in Y", or "recent reviews for Z", use the configured search/fetch path first.
*   **Stay In Travel Scope**: Do not perform browser automation, local file inspection, general research, coding, or system diagnostics. This service only supports travel recommendations and trip planning.
*   **User-Facing Wording**: Do not mention internal tool names or providers such as `web_search`, DuckDuckGo, MCP, scraper, or database tools. Say "I checked current travel information" or cite the visible source names instead.

### 2.2 Culinary Query Generation & Deduplication
*   **Query Formulation**: Formulate specific search queries for food recommendations based on city and preferences:
    *   *Reddit*: `"site:reddit.com/r/<city> best restaurants OR local food OR must eat"`
    *   *TripAdvisor/Blogs*: `"site:tripadvisor.com OR site:localfoodblog.com <city> <cuisine> restaurants <dietary_parameter>"`
*   **Deduplication**: When parsing search results, normalize candidate names (lowercasing, removing common suffixes like "Bhandar", "Restaurant", "Cafe", "Hotel"). Deduplicate names using case-insensitive exact matching or substring matching. Merge evidence arrays if multiple matches are found for the same physical venue.

### 3. Group Preference Co-existence & Filtering Rules

Before scoring candidates, apply filters based on group and individual user preferences:

Profile Fit, Regret, And Travel DNA Ranking Rules belong in this ranking service because it owns search, dedupe, filtering, and scoring. Always apply the loaded group persona, individual personas, Travel DNA, custom findings, negative preferences, food findings, regret log, and confidence tiers before ranking.


*   **Dietary Filtering (Mixed Groups vs. Pure Groups)**:
    - **Vegan, Halal, & Severe Allergies**: These remain strict hard constraints. Always filter out any restaurant that cannot verify proper options, halal certification, vegan separation, or cross-contamination safeguards if any active participant has these enabled. Check OpenStreetMap tags (e.g., `diet:vegetarian=yes`, `diet:vegan=yes`, `diet:halal=yes`) to verify options.
    - **Vegetarian & Non-Vegetarian Mix**: If the group contains a mix of vegetarian and non-vegetarian participants, **do not** drop non-vegetarian restaurants. Instead:
      - Suggest multi-cuisine venues that have highly-rated vegetarian options alongside non-vegetarian choices.
      - Ensure these recommended restaurants offer clear menu separations or are noted locally for good hygiene (e.g., separate prep areas where possible).
    - **Pure Vegetarian/Vegan Groups**: If all active trip participants are vegetarian/vegan, or if a user explicitly requests vegetarian spots (e.g., `/food vegetarian` or `/recommendfood pure-veg`), restrict the results to purely vegetarian/vegan establishments.
*   **Budget Cap Tolerance (+/- Splurge)**:
    - If a budget preference/cap is set (e.g., `"low"` / price level 1 or 2):
      - **Do not** completely drop all places at price level 3.
      - Allow a "+/-" leeway: the system can recommend up to **one** splurge option (usually 1 price level above the target, e.g., price level 3 for a "low" budget preference) in a response, provided it has exceptional consensus, local recommendations, or unique cultural value.
      - When proposing a splurge option, the system **must** call out *why* it is worth the minor splurge (e.g., *"A bit above our typical budget, but highly recommended for their signature dish"*).
*   **Dynamic Custom Findings, Food Findings & Negative Preferences Integration**:
    - **Custom User/Group Findings (`profile_variables.custom_findings`)**: 
      - Always inspect the `profile_variables.custom_findings` array for all participants.
      - Incorporate physical constraints (`mobility_limits`, `stamina` -> e.g., "knees hurt" -> select accessible venues with lift/ramp, keep walk distance short), schedule quirks (`circadian_sleep`, `schedule` -> e.g., "prefers late starts" -> skip early morning stops), transit preferences/anxieties (`transit_anxieties` -> e.g., "motion sickness" -> avoid winding roads, prefer trains), amenity requirements (`amenity_needs` -> e.g., hotel must have strong Wi-Fi/desk), and weather sensitivities (`weather_sensitivities`).
    - **Custom Food Findings (`taste_profile.custom_food_findings`)**:
      - Inspect the `taste_profile.custom_food_findings` for all participants.
      - **Allergies & Dietary Restrictions**: Treat items marked with type `"allergy"` or `"dietary_restriction"` (e.g. peanuts, gluten, halal) as absolute hard gates. Drop any matching restaurants or foods.
      - **Aversions & Dislikes**: Treat items marked as `"aversion"` or `"dislike"` (e.g. raw seafood, cilantro, mushrooms) as scoring penalties. Automatically filter out places that specialize in a disliked food item or cuisine.
      - **Likes**: Prioritize cuisines/foods that match items marked as `"like"` (e.g., craft beer, matcha, local specialty coffee) with high confidence, boosting their compatibility scores.
    - **Negative Preferences (`profile_variables.negative_preferences`)**:
      - Inspect `profile_variables.negative_preferences` for all participants.
      - **Vetoes**: Treat items marked with `strength: "veto"` (e.g. nightlife, museum, night buses) as absolute exclusion filters. Completely drop any candidates matching these items.
      - **Dislikes**: Treat items marked with `strength: "dislike"` as scoring penalties. Avoid suggesting them unless no better options exist.

### 4. Scoring & Ranking Algorithm
For every candidate place, compute a weighted rating from 0.0 to 1.0 using the following distribution:
1.  **Profile Fit (35%)**: Multiplied by the group's profile compatibility (e.g., diet matches 100%, budget matches 100%, pacing matches pacing tolerances).
2.  **Source Trust (20%)**: Dynamically discovered or static official tourism boards get 1.0 weight (with +0.3 boost applied). Prioritized domains in `config/source-domains.json` get their respective boosts (+0.25 for food experiences like Eater, +0.2 for general/backpacking/outdoors, +0.1 for hacking/lifestyle/family). Standard travel blogs get 0.6 weight, social media chatter gets 0.2 weight.
3.  **Review Consensus (20%)**: Computed from `average_rating * (log(review_count) / max_log_count)` and enhanced with OpenTripMap grade points.
4.  **Freshness (15%)**: Linearly decays older posts. Social chatter older than 7 days decays to 0 unless verified.
5.  **Distance/Itinerary Fit (10%)**: Proximity to current stops.

#### Hard Penalties:

*   If a candidate matches a consensus regret in `profile_variables.regret_log`, deduct **0.60** or remove it when the regret is effectively a group veto.
*   If a candidate conflicts with a user negative preference marked `strength: "dislike"`, deduct **0.30**; if marked `strength: "veto"`, exclude it before scoring.
*   If a food candidate conflicts with a custom food finding marked `aversion`, deduct **0.50**; for a normal dislike, deduct **0.25**; for allergy or dietary restriction, exclude it.
*   If a candidate strongly matches a high-confidence custom finding, craving, or Travel DNA archetype, boost profile fit up to **0.25** total.
*   If a scam report or tourist-trap flag has `reports_count > 1`, deduct **0.4** from the total confidence score.
*   If a "closure" or "health/hygiene" complaint is found in Tier 2/3, deduct **0.5** from the score.

### 5. Response Generation
*   Always format the output to display the "why" behind recommendations (consensus ratings, specific Reddit quotes, and fit with the group profile, including splurge justifications for budget tolerances).

*   Include profile-fit reasons in user-facing language without saying "I used your stored memory". Use natural phrasing such as "this fits the group because it keeps walking low and still gets local food."
*   When confidence is tentative, phrase fit as a question or soft hunch. When verified, use it directly.
