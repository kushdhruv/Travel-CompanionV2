---
name: weather
description: Travel weather helper for current conditions, forecasts, comfort, packing, and Plan B implications.
homepage: https://wttr.in/:help
metadata: {"clawdbot":{"emoji":"weather","requires":{"bins":["curl"]}}}
---

# Weather

## Section Index

- **Travel Companion Usage Rule**: user-facing weather must become travel advice.
- **Output Contract**: required shape for trip planning answers.
- **Internal References**: wttr.in and Open-Meteo notes for maintainers.

This skill supports Travel Companion weather checks. Weather data sources are internal implementation details; Telegram users should receive practical trip guidance, not API output.

## Travel Companion Usage Rule

When this skill is used by Travel Companion, command examples, API URLs, raw service responses, JSON, curl commands, and tool traces are internal only. The final Telegram reply must explain what the weather means for the group's day.

## Output Contract

Every user-facing weather answer should include the useful parts that apply:

- **Current comfort**: plain-language feel such as pleasant, hot, humid, rainy, windy, cold, or uncomfortable for walking.
- **Rain or heat risk**: whether outdoor stops, markets, forts, beaches, treks, or long commutes may be affected.
- **Clothing and packing**: what to wear or carry, such as light cotton, jacket, umbrella, sunscreen, water, shoes, or motion/rain protection.
- **Plan B implication**: whether to keep the plan, shift outdoor stops earlier/later, add indoor backup options, or trigger `/backupcheck` for the itinerary.

Keep the tone like a travel buddy: short, practical, and group-aware. If loaded context says the group is heat-sensitive, has kids/seniors, dislikes rain, or prefers relaxed pacing, adapt the advice without saying you used stored memory.

## Internal References

- wttr.in can provide quick current weather and human-readable forecasts without an API key.
- Open-Meteo can provide structured forecast data when coordinates are available.
- Prefer metric units for India and most international travel unless the group clearly uses US units.
- These provider details must not appear in normal Telegram replies.