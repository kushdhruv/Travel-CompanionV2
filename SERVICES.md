# SERVICES.md - Travel Companion Services

## Purpose

This file lists the specialist services that sit below Travel MCP. Each service should stay focused, deterministic where possible, and structured enough for the orchestrator to compose safely.

## Services

### Place Intelligence
* File: `skills/travel-companion-intelligence/SKILL.md`
* Responsibility: Rank places, hotels, and landmarks using structured sources, discussion nuance, freshness, and confidence scoring.

### Food Analyst
* File: `skills/travel-companion-food-analyst/SKILL.md`
* Responsibility: Evaluate dining spots against dietary constraints, local authenticity, queue friction, and hygiene warnings.

### Hotel Analyst
* File: `skills/travel-companion-hotel-analyst/SKILL.md`
* Responsibility: Evaluate lodging options for safety, cleanliness, value, and hidden fees.

### Live Signals
* File: `skills/travel-companion-live-signals/SKILL.md`
* Responsibility: Detect real-time weather, closure, scam, and transit disruptions.

### Weather
* File: `skills/weather/SKILL.md`
* Responsibility: Fetch current weather and forecasts for itinerary and packing decisions.

### Playwright
* File: `skills/playwright/SKILL.md`
* Responsibility: Escalate to browser-based inspection for rendered content, multi-step flows, or JS-heavy pages.
