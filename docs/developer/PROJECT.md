# PROJECT.md - Travel Companion

## Vision

To empower groups of travelers by providing an intelligent, AI-driven companion that simplifies planning, enhances group coordination, and enriches travel experiences through seamless communication, automated itineraries, budget splitting, and personalized local recommendations.

---

## Core Requirements

### Communication & User Support
*   **Telegram-First (Exclusive)**: The primary interface and communication channel is Telegram group chats and direct messages (DMs). There is no requirement for other messaging platforms like WhatsApp.
*   **Multi-User Group Support**: Designed for multi-user collaboration within a group chat. The bot keeps track of who is speaking, who is part of the trip, and who has agreed to specific proposals.

### Interactive "Buddy" Personality (Engagement System)
*   **Proactive Companionship**: The bot is a friendly, active co-planner ("Buddy/Companion") rather than a silent log-keeper. It engages users proactively rather than just waiting for commands.
*   **Conversational Onboarding (Local Cousin Persona)**: Welcomes users to new cities with expert, local recommendations (tailored dynamically to the type of destination: heritage, adventure, beach, metropolitan, or spiritual) rather than dry menus. Uses a conversational check-point sequence to verify first-time status, group composition, season/weather parameters, and interest priorities.
*   **Dynamic Implicit Profiling**: Automatically categorizes groups and tracks key demographics and multi-dimensional lifestyles. Rather than using static stereotypes (e.g. shopping vs eating), interests are mapped dynamically based on the city type. For example, in an adventure hub (like Manali), it profiles for adrenaline vs wellness; in a heritage hub (like Jaipur), it profiles for sightseeing vs handicraft shopping; in a metropolitan center, it profiles for nightlife vs culinary exploration.
*   **Dynamic Choice Autonomy**: The bot oscillates between suggesting choices for users (e.g. proposing a specific activity/stop by default) and requesting user decisions. It learns and shifts profile weightings based on how users respond to these proposed choices.
*   **Consensus Polls**: Supports manual native Telegram polls for group decisions using `/poll <question> | <option 1> | <option 2>`, with automatic debate detection planned for a later phase.
*   **Proactive Daily Updates**: Delivers friendly morning briefings (local weather, daily itinerary overview, packing/clothing suggestions) and evening check-ins (collecting daily expenses, asking if stops were completed).
*   **Real-time Mood & Satisfaction Check-ins**: Periodically prompts the group (during evening check-ins or after landmark visits) for quick satisfaction ratings on food, activities, or pacing using emojis or short polls. The agent immediately uses this to adapt the active plan and updates the group's long-term profile.
*   **Gamified Icebreakers & Travel Trivia**: Intersperses travel planning with historical fun facts, trivia about upcoming landmarks, and light gamified challenges to maximize interaction.
*   **Fatigue & Mood Tracking**: Monitors group sentiment/fatigue (e.g. through quick icebreaker questions) and dynamically adjusts itinerary recommendations (suggesting relaxing cafes or spas if the group is tired).
*   **Shared Photo Album & End-of-Day Digital Postcard**: Allows group members to upload photos of the day to the chat. The bot organizes them and generates a beautiful, shareable "Digital Postcard" image at the end of the day summarizing landmarks visited, group spend, and a selected photo.
*   **Post-Trip Nostalgia & Throwback Memories**: Generates a downloadable "Trip Journal" PDF summarizing distance, itinerary, expenses, and fun group awards (e.g., "The Treasurer", "The Early Bird"). Sends nostalgic throwback memories to the group chat on the trip's anniversary to spark plans for the next trip.

### Rich Local Intelligence & Planning
*   **Dynamic Micro-Itineraries**: Handles spontaneous, time-bounded requests when users arrive at a destination (e.g. "I'm here now, tell me what to explore in 3 hours within a low budget").
*   **Hyper-Local Commute & Transit Advisor**: Recommends cost-effective, authentic local transit options (such as shared auto-rickshaws, metro routes, local buses, and e-rickshaws) and describes typical fare rates so travelers avoid overpaying or booking private taxis unnecessarily.
*   **Multi-Source Crowd Food Aggregator**: Combines ratings and reviews from Google Maps, Reddit travel threads, TripAdvisor, and local culinary blogs. It categorizes recommendations by dietary preferences (e.g. pure vegetarian, vegan, halal) and highlights local must-try specialties.
*   **City Safety & Scam Advisor**: Maintains a compiled guide of popular tourist traps, active scams, and safety tips for the current city to protect users.
*   **Interactive Landmark Profiles**: Displays detailed, kid-friendly cards for major landmarks containing operational hours, ticket prices, official booking links, and accessibility details.
*   **Taxi/Ride-hailing Assist**: Direct links to local booking apps (e.g., Uber, Ola, Rapido, Grab) or contact details of local cab operators with typical fare estimates.
*   **Time & Budget Filters**: Applies strict, user-defined filters (e.g. "Only show spots within ₹500 entry fee" or "activities that take less than 2 hours") to all recommendation outputs.
*   **Disruption Recovery (Plan B)**: Automatically recommends nearby indoor or weatherproof backup activities (cafes, museums, covered markets) if bad weather is detected or if a user reports a landmark is closed.
*   **Shared Anonymized Global City Knowledge Base**: Real-time feedback, safety alerts, and restaurant/landmark ratings collected from any group are synthesized, anonymized (stripping chat IDs and user details), and saved in the public cities JSON directory under `data/cities/`. The bot automatically loads this shared local wisdom through `lookup_public_city` when any other group plans a trip or explores that city.

### Pre-Trip Planning & Preparation
*   **Dynamic Packing Matchmaker**: Generates a weather-appropriate packing list. Allows group members to claim items (e.g., "Alice is bringing the umbrella, Bob is bringing the first aid kit") to ensure no duplicate packing.
*   **Group Preferences Compatibility Index**: Calculates a pairwise compatibility percentage between group members based on their Individual Travel DNAs using `/compatibility`. Highlights shared interests (where both score > 20) and flags potential friction points (archetype score difference > 25) with custom tips.
*   **Real-time Budget balancing Leaderboard**: Maintains a live ledger of expenses, notifying the group of who is currently ahead in spending and suggesting who should pay next to keep things balanced (reducing money-talk friction).

### Travel Management Features
*   **Group Travel Focus**: Core capabilities are tailored for collaborative trip planning (handling group-wide preferences, shared budget sheets, and joint itineraries).
*   **Long-Term Memory & Group Profiling**:
    - *Individual Travel DNA*: A persistent travel style archetype (Explorer, Food Hunter, Budget Ninja, etc.) mapped per-user, persisting across all chats and eliminating cold starts when joining new groups.
    - *Group Travel DNA*: Aggregated group personality derived as the weighted average of individual member DNAs, adjusted by group-specific signals.
    - *Memory Confidence Tiers*: Tracks confidence levels (0.0-1.0) on all inferred data, hedging assertions appropriately across 4 tiers (Speculative, Tentative, Confident, Verified) and supporting explicit user corrections via a `user_corrected` flag.
    - *Trip Regret Learning (Negativity Bias)*: Post-trip regrets (e.g., "too many museums") carry a 2x weight penalty (2.5x for consensus regrets) compared to positive ratings, immediately updating DNA profiles and steering recommendations away from disliked categories.
*   **Next-Trip Taste Inheritance**: When starting a new trip, the bot automatically inherits the group's distilled taste profile as the default baseline. It plans itineraries and suggests spots aligning with this profile unless group members explicitly command otherwise.
*   **Itinerary Generation**: Automatically generates a structured travel itinerary. Users can adjust stops, times, or details in real-time.
*   **Budget Planning & Split-Billing**: Tools to log shared expenses (e.g. accommodations, transport, dinner) and automatically calculate "who owes whom how much" at the end of the trip.

---

## Telegram User Interaction Loop

The Travel Companion operates on a command-driven, structured dialog loop:

1.  **Creation**: A group member adds the bot to a Telegram group and runs `/newtrip Japan Adventure`. The bot creates a trip session and maps the Telegram Chat ID to the trip.
2.  **Onboarding**: Group members list their preferences or dietary restrictions (e.g., `/adddestination Tokyo`, `/diet vegan`). The bot updates the group's profile.
3.  **Itinerary Draft**: The bot generates an initial draft. Members comment or run `/addstop Day 1 Visit Shibuya Crossing`. The bot regenerates the itinerary and displays the updated schedule.
4.  **Expense Logging**: During the trip, members type `/addexpense 12000 "Dinner at Sushi Zanmai" @johndoe`. The bot records that John paid 12,000 yen for the group.
5.  **Settlement**: At the end of the trip, running `/balances` returns a simplified debt resolution sheet showing the exact transfers required to settle up.

---

## Isolation Principle

*   **Standalone Agent Isolation**: Travel Companion must operate independently of any other agent, personal memory, or shared OpenClaw workspace. No direct access or leakage of unrelated agent context is permitted.
*   **Workspace Boundary**: All project state, schemas, and configurations live inside the configured Travel Companion workspace. Docker standalone defaults to `/home/node/.openclaw/workspace/projects/travel-companion`.
*   **Data Separation**: Runtime trip, group, direct-message, expense, and public-city records live in structured JSON storage under the configured `data/` directory. `data/users/` is retired legacy storage and must not be used by runtime code. Access is mediated by the context loader plugin to enforce group isolation.
