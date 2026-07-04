# ROADMAP.md - Travel Companion

This roadmap guides the long-term development of the Travel Companion agent. It is organized into modular phases designed to resolve real-world traveler pain points (consensus, commute cost, safety, culinary discovery, photo sharing, and post-trip nostalgic follow-ups) to ensure high user retention.

---

## Phase 1: Foundation & MVP Setup (Completed)

**Goal**: Establish core infrastructure, isolated agent registration, multi-trip schemas, and basic Telegram group chat command loop.

**Completed Milestones**:
*   [x] **Isolated Agent Registration**: Add the `travel-companion` agent to `openclaw.json` with its specific workspace and bindings.
*   [x] **Persona Configuration**: Create local `IDENTITY.md`, `SOUL.md`, `USER.md`, and `TOOLS.md` files inside the project workspace.
*   [x] **Multi-Trip JSON memory**: Design schemas to support multiple trips per group and prevent cross-group data leakage via `group_id` validation.
*   [x] **Develop Travel Companion and MCP Layers**: Create `skills/travel-companion-core/SKILL.md` for user-facing orchestration and `skills/travel-companion-mcp/SKILL.md` for specialist routing.
*   [x] **Command Syncing & Silencing**: Suppress intermediate tool/progress logs by disabling preview streaming, and configure BotFather command autocomplete.

---

## Phase 2: Pre-Trip Planning & Active "Buddy" Engagement

**Goal**: Resolve pre-trip alignment issues and introduce the proactive "Buddy" personality to spark user interaction.

**Key Milestones & Tasks**:
*   [x] **Group Preferences Compatibility Matcher**:
    *   Implement `/compatibility` command that aggregates all group members' travel styles (e.g. John: nature + budget, Alice: luxury + shopping) and computes a Group Compatibility Index for landmarks.
*   [x] **Dynamic Collaborative Packing Matchmaker**:
    *   Implement `/pack` to generate a weather-appropriate packing checklist based on the destination weather forecast.
    *   Allow members to claim items (e.g., `/claim umbrella` or `/claim firstaid`) to prevent duplicates and keep the group coordinated.
*   [x] **Manual Interactive Consensus Polls**:
    *   Implement `/poll <question> | <option 1> | <option 2>` for native Telegram polls with text fallback.
*   [ ] **Automatic Debate Detection Polls**:
    *   Later, teach the bot to monitor chat discussion and launch polls when group members are stuck deciding on locations, schedules, or dining spots.
*   [x] **Proactive Daily Briefing Loop**:
    *   *Morning Briefing*: Proactively post local weather, daily schedule highlights, clothing recommendations, and landmark fun facts.
    *   *Evening Check-in*: Prompt the group to review what they accomplished, collect expense receipts, and capture group fatigue levels (1 to 5).
*   [x] **Fatigue & Mood Engine**:
    *   Dynamically recommend lighter, relaxing activities (spa, viewpoints, cafes) for the next day if the group fatigue score is high.
*   [x] **Real-Time Mood & Satisfaction Check-ins**:
    *   Prompt the group after landmark visits or dining stops for a quick rating/review (using Telegram emojis or poll feedback).
    *   Instantly process this feedback to calibrate the remaining daily plan (e.g. adding rest stops or picking different cuisines).
*   [x] **Long-Term Memory Profiling & Taste Inheritance**:
    *   Update `/newtrip` command logic to automatically load the group's distilled taste profile from their history (e.g. early bird pacing, budget tolerances, dining preferences) and apply it as the default planning baseline for the new trip.
    *   Synthesize and save group character, tastes, and preferences incrementally during the trip and finalize them at the end of each trip to update the long-term group profile database.


---

## Phase 3: Hyper-Local Commute, Safety, & Weather Disruption

**Goal**: Help groups navigate safely, travel like locals to save money, and adapt immediately when trip disruptions occur.

**Key Milestones & Tasks**:
*   [x] **Local Commute Advisor**:
    *   Provide guides on how local people commute in the target city (shared autos, metros, local buses, e-rickshaws) including typical pricing ranges, boarding etiquette, and direct map directions.
*   [x] **City Safety & Scam Advisor**:
    *   Proactively compile and display city-specific safety warnings (tourist trap alerts, taxi overcharging schemes, pickpocket spots) when arriving.
*   [x] **Landmark Profile Meta-Cards**:
    *   Provide rich cards for attractions including operational timings, ticket prices, official booking links, accessibility, and kid-friendliness reviews.
*   [x] **Spontaneous "Here Now" Micro-Itineraries**:
    *   Implement a quick micro-itinerary generator. For example, if a user sends `/herenow 3h budget=low`, the bot outlines a step-by-step walking plan for the immediate vicinity.
*   [x] **Disruption Recovery Engine (Plan B)**:
    *   If bad weather is detected or if a user reports a landmark is closed, automatically search for and suggest nearby indoor alternatives (museums, cafes, covered markets).
*   [x] **Shared Anonymized Global City Knowledge Base**:
    *   Build a pipeline that synthesizes raw user ratings and safety warnings (from check-ins and ratings), strips out all identifiable user/chat metadata, and updates the public city JSON guides under `data/cities/`.
    *   Configure the planning engine to query this crowdsourced record through `lookup_public_city` whenever *any* group starts planning a trip or exploring that city.

---

## Phase 4: Crowd-Sourced Culinary Engine, Photo Postcards, & Throwback Nostalgia

**Goal**: Build the culinary review aggregator, introduce visual photo-sharing mechanics, and implement post-trip throwback elements for repeat retention.

**Key Milestones & Tasks**:
*   [x] **Reddit, Maps, & Forum Culinary Aggregator**:
    *   Aggregate dining recommendations by scanning Google Maps reviews, parsing Reddit travel threads (e.g. `r/jaipur` or `r/travel`), and local food blogs to recommend authentic local dining rather than tourist traps.
*   [x] **Dietary & Constraint Filters**:
    *   Enforce strict dietary parameters (pure vegetarian, vegan, halal, gluten-free) and budget limits across all searches.
*   [x] **Live Budget balancing Leaderboard**:
    *   Maintain a live ledger of expenses. Suggest who should pay for the next activity based on who is currently ahead in spending to reduce group money-talk awkwardness.
*   [x] **Shared Photo Album & End-of-Day Digital Postcard (Prompt-Level)**:
    *   Allow users to upload pictures of the day. Intercept and log photo file IDs at the prompt level, compiling day highlights into Markdown postcards with SVGs stored in the cache.
*   [x] **Trip Retrospective Journal & Anniversary Throwbacks (Prompt-Level)**:
    *   *Trip Journal*: Generate a structured Markdown summary journal of the trip containing settlements, photos, and awards, staging direct PDF rendering as a future presentation layer.
    *   *Anniversary Throwback*: Configure prompt-level routine checks for completed trips, sending throwback memory cards 1 year post-completion based on the `completed_at` timestamp.

## Phase 5: Currency-Safe Splits, Settlement UX, & Local Exports

**Goal**: Enhance the core travel product with multi-currency splitting, a live Frankfurter-backed FX rate engine, local CSV/ICS exports, and a lightweight ticket/booking reference list, with high-risk payment handles and Google OAuth deferred.

**Key Milestones & Tasks**:
*   `[x]` **Phase 5A: Currency-Safe Expense Engine**:
    *   Add currency fields (`home_currency`, `logged_amount`, `logged_currency`, `converted_amount`, `fx_rate`, `fx_source`, `fx_fetched_at`) to trip expenses.
    *   Use decimal-safe rounding and preserve backward compatibility with pre-existing expenses.
    *   Query the open-source, central-bank backed Frankfurter API (with ExchangeRate-API fallback) and cache exchange rates daily under `data/fx-cache/`.
    *   Add `/sethomecurrency` and enhance `/addexpense` to convert currencies.
*   `[x]` **Phase 5B: Settlement UX**:
    *   Improve `/balances` to display home-currency totals along with original-currency logs as comments.
    *   Add optional `/setpayment` to record handles, but keep clickable links disabled by default (provide instructions instead of links). Never expose handles unless the user explicitly opts in.
*   `[x]` **Phase 5C: Exports Before OAuth**:
    *   Implement `/export csv` to write a local spreadsheet ledger of group expenses to `data/trips/exports/`.
    *   Implement `/export calendar` to write a local `.ics` calendar events file of itinerary stops.
    *   Defer Google Workspace Calendar/Sheets OAuth sync until explicit security vetting is completed.
*   `[x]` **Phase 5D: Document References, Not Vault**:
    *   Implement `/tickets` to log and list lightweight booking numbers and check-in times.
    *   Strictly prohibit storing full documents, passport scans, QR codes, or sensitive vouchers in plaintext JSON.

---

## Phase 6: Language Translation, Offline Packs, Chat Summaries, & Secure Vaults

**Goal**: Extend the core travel experience with translation utilities, local offline packages, discussion summaries, and client-pin obfuscated secure data stores.

**Key Milestones & Tasks**:
*   `[x]` **Phase 6A: Real-time Language Translation Helper & Pronunciation Guides**:
    *   Implement `/translate <phrase> [target_lang]` to provide local language script translations.
    *   Generate readable Romanized transliterations (e.g. Romaji/Devanagari transliteration).
    *   Synthesize simple syllable-by-syllable phonetic pronunciation guides.
*   `[x]` **Database Isolation & Security (3-Layer Architecture)**:
    *   Create a custom `travel-context-loader` plugin to enforce group isolation and secure access control.
    *   Design clean schemas for data reads and writes. (Note: SQLite database migration was completed but subsequently deprecated in favor of flat JSON storage under `data/` to resolve sandbox compilation dependencies and storage desync).
*   `[ ]` **Phase 6B: Offline trip package Generation**:
    *   Generate a single responsive, offline-viewable HTML package containing full schedules, safety tips, commutes, tickets list, and translation logs under `data/trips/exports/`.
*   `[ ]` **Phase 6C: Group Chat Summaries (Debate Synthesizer)**:
    *   Synthesize group conversations (last 50 messages) into a structured checklist of agreements and outstanding debates.
*   `[ ]` **Phase 6D: Encrypted Reference Vault**:
    *   Create `/secure` helper driven by client-side 4-digit PIN to store obfuscated reference details, ensuring plaintext is never written to local files.

---

## Phase 7: Habit Loop Validation & Moat Buildout

**Goal**: Turn the antigravity strategy into a disciplined product plan that favors the highest-leverage retention loops before broader concierge complexity.

### Research Summary

Current incumbents already cover the obvious baseline jobs:

*   Planning and collaboration: itinerary builders, saved places, route previews, and shared trip editing.
*   Expense splitting: shared balances and settlement tools.
*   Booking assistance: search, compare, manage reservations, and increasingly AI-assisted planning.

The opportunity for Travel Companion is not to out-book or out-map those tools. The opportunity is to become the proactive layer that:

*   notices problems before the traveler asks,
*   keeps group decisions moving,
*   preserves trip memory across phases,
*   and turns the trip into a repeatable habit loop instead of a one-time booking event.

### Prioritized Next Bets

*   `[x]` **1. Proactive Plan B Engine - Command Contract**
    *   Build the weather and disruption swap flow first.
    *   This is the clearest trust-building feature because it prevents a bad day from becoming a ruined trip.
    *   Implemented the `/backupcheck`, `/backupaccept`, and `/backupdismiss` contracts.
    *   Store pending interventions and acceptance/dismissal metrics in `current_trip_state` before promoting them to a normalized analytics schema.
*   `[x]` **1B. Proactive Plan B Engine - Runtime State Tools**
    *   Added scoped plugin tools for proposal creation, duplicate suppression, acceptance, dismissal, itinerary replacement, and habit-loop metric updates.
    *   Mirrored the updated `travel-context-loader` plugin to the installed extension path as version `1.3.0` to support registry loading.
*   `[x]` **1C. Proactive Plan B Engine - Dispatcher Invocation**
    *   Connect morning/evening dispatcher calls to `/backupcheck today|tomorrow`.
    *   Expose `load_scheduler_targets` tool to safely bypass sandboxed agent file-read blocks (`file_fetch` / `exec`) during dispatcher crons.
    *   Automatically synchronize data changes to the `routine_registry.json` target file in the loader plugin to ensure a single source of truth.
    *   Use the plugin's duplicate suppression so the group does not receive repeated proposals for the same stop/risk within 12 hours.
    *   Verify live forecast and closure data quality across at least two real destinations.
*   `[ ]` **2. Zero-Friction Expense Capture**
    *   Add receipt OCR and natural-language expense parsing for group chats.
    *   This removes the highest-friction recurring chore in group travel.
*   `[ ]` **3. Offline Trip Package**
    *   Ship a single responsive offline export that bundles itinerary, tickets, safety notes, and translation helpers.
    *   This is the best premium fallback for roaming or low-connectivity trips.
*   `[ ]` **4. Safety and Scam Alerts**
    *   Add geofenced or location-aware warnings only after privacy and telemetry rules are explicit.
    *   This feature should be staged after the core intervention loops are stable.
*   `[ ]` **5. Post-Trip Retention Assets**
    *   Make journals, postcards, awards, and anniversary throwbacks the default retention layer.
    *   These features reinforce memory, sharing, and the next-trip loop.

### Validation Questions

*   Do users engage with the bot when it acts proactively, or only when they issue commands?
*   Which intervention creates the strongest repeat usage: Plan B, receipt capture, or offline pack?
*   Does the group invite loop actually convert silent participants into active users?
*   Which artifacts get shared outside the group chat and drive referrals?

### Success Metrics

*   Command retention across trip phases.
*   Group participation rate during active trips.
*   Number of proactive interventions accepted by users.
*   Share rate for journals, postcards, and trip summaries.
*   Premium conversion from the highest-friction features.
