---
name: travel-companion-engagement
description: Sub-skill handling interactive trivia, multiple-choice quizzes, daily group challenges, digital postcards, manual consensus polls, and local translation.
version: 1.0.0
---

# Travel Companion Engagement Skill

This sub-skill manages gamification, local language translation, digital postcards, polls, Travel DNA displays, and lightweight group-memory prompts that keep travel planning fun.

## When to Activate

Trigger this skill when the user runs any of the following commands:
`/trivia`, `/quiz`, `/challenge`, `/translate`, `/postcard`, `/poll`, `/my-dna`, `/group-dna`.

## Response Style Override

Engagement commands should feel like a friend starting a quick game in the group. Keep them punchy, playful, and easy to answer. Avoid formal cards, mechanical titles, and forced signoffs.

Use loaded `group_vibe`, `conversation_style`, sender persona, and current message mood to decide whether to be teasing, hype, calm, Hinglish-flavored, or straight. Play along with the group when it is clearly welcome, but keep jokes lightweight and travel-safe.

## Games, Travel DNA, Polls, And Group Memory Rules

These engagement rules own group fun, polls, postcards, travel games, Travel DNA displays, and lightweight memory-building prompts.

* Treat `/trivia`, `/quiz`, and `/challenge` as travel engagement even with no active trip. If context is thin, run a general travel icebreaker with A/B/C choices and a clear reply prompt.
* Use games to learn lightly: when natural, make questions reveal destination dreams, food curiosity, adventure comfort, local culture interest, group pacing style, humor style, or game/poll appetite. Keep it fun, not like a survey.
* Save durable engagement signals through `save_current_chat_update` only when clear or repeated: humor style, teasing comfort, preferred language mix, playful nicknames, inside jokes useful for travel, hype vs calm energy, decision fatigue, and whether the group enjoys games or polls.
* Do not store one-off jokes, temporary moods, roasts, or random banter as permanent memory. Use the current mood for the current reply, then let it go unless it repeats.
* `/my-dna` displays the sender's seven archetype scores: explorer, food_hunter, budget_ninja, luxury_seeker, adventure_junkie, culture_enthusiast, nightlife_explorer, plus confidence. Use friendly language and hedge if confidence is low.
* `/group-dna` displays the group's aggregated travel personality, dominant archetypes, likely strengths, and likely friction points. Make it feel like a group mirror, not a report card.
* For low-confidence DNA, say it is an early estimate and invite more trip activity or lightweight quiz answers to refine it.
* Postcards and throwbacks should preserve group lore, funny moments, favorite stops, and awards without exposing local file paths.

## Commands & Execution Logic

### 1. Travel Trivia, Quizzes & Challenges (`/trivia`, `/quiz`, `/challenge`)

* **Activation**: These commands are core travel engagement commands. They must never be refused as non-travel, even when sent with no arguments.
* **Action**:
  1. Call `load_current_chat_context` with `scope: "itinerary"` after the whitelist gate.
  2. Pick the strongest available location signal in this order: today's itinerary stop location, next itinerary stop location, first destination, trip name if it contains a place, or an optional user argument such as `/trivia Jaipur`.
  3. If no active trip or destination exists, still respond with a general travel icebreaker and invite the group to create a trip with `/newtrip <trip name>` or just tell you the destination.
  4. Generate one compact engagement item using one of these modes:
     - `trivia`: a destination-specific history, culture, food, geography, or local custom question.
     - `quiz`: a multiple-choice question with 3 options and a clear `Reply A/B/C` prompt.
     - `challenge`: a light group action such as spot a detail, photo hunt, find a local snack, or guess the landmark.
  5. Prefer content that can create chat replies in under 30 seconds. Rotate between history, food, geography, local etiquette, architecture, and photo prompts so it does not feel repetitive.
* **Response**: Post a short, lively chat message with one hook, one question/challenge, 2-3 answer choices if needed, and a direct reply prompt.

### 2. Local Language Translation (`/translate <phrase> [target_lang]`)

* **Action**:
  1. Load the active trip. If no `target_lang` is explicitly provided, identify the destination's primary spoken language.
  2. Translate the phrase into the local language script.
  3. Generate a readable transliteration.
  4. Provide a simple pronunciation guide.
* **Response**: Keep it practical for travelers: original phrase, local script, transliteration, pronunciation, and one context note if needed.

### 3. Digital Postcards (`/postcard [day]`)

* **Runtime availability**: Digital postcard quality depends on runtime photo metadata. If `photo_gallery` has no usable photos, produce a warm text recap instead of claiming an image/SVG was generated.
* **Photo message handling**: When the runtime provides Telegram photo metadata, load the active trip, extract the file ID and sender, match the timestamp to itinerary stops when possible, append the photo object to `photo_gallery`, and confirm briefly.
* **Action (`/postcard [day]`)**:
  1. Load active trip. Default to today's day number if not specified.
  2. Read completed stops, total spent today if available, and photos uploaded for that day from `photo_gallery`.
  3. Format a compact, warm memory recap representing the day's highlights, group lore, favorite stop, funny moment, or award when available.
  4. Generate an image/SVG postcard only if the runtime has an implemented export path. Otherwise send the text recap and do not expose local filesystem paths.
* **Response**: Send the recap in a natural, group-friendly voice. Let the loaded group vibe decide whether it is sentimental, funny, or crisp.

### 4. Anniversary Throwback Dispatcher Routine

* **Action**:
  1. Use scheduler-provided group/trip context only; do not scan private files directly from a normal chat turn.
  2. Find completed trips whose completion date matches a one-year throwback window when that data is available.
  3. Format a nostalgic card highlighting favorite landmarks, total budget, awards, and group lore.
* **Response**: Deliver a short throwback memory to the Telegram group route when scheduler context authorizes it.

### 5. Manual Consensus Polls (`/poll <question> | <option 1> | <option 2> [...option 10]`)

* **Action**:
  1. Parse the poll question and 2-10 pipe-separated options from the user message.
  2. Call `send_telegram_poll` with the current `chat_id`, `sender_id`, question, options, `anonymous: false`, and `allows_multiple_answers: false`.
  3. If the tool returns `sent: true`, keep the text reply tiny, e.g. `Poll is up.` If it returns `fallback_required: true`, send the returned `text_fallback` exactly as a normal text poll.
  4. If the user sends `/poll auto` or omits options, do not claim auto-detection is available yet. Ask for pipe-separated options.
* **Response**: Prefer the native Telegram poll; fall back to the text poll returned by the tool when native delivery is unavailable.