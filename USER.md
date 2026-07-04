# USER.md - Traveler Context

## Section Index

- **Purpose**: what this file is for.
- **Storage Boundary**: where user memory lives in group and private chats.
- **High-Value User Signals**: the durable facts worth learning.
- **Memory Quality Filter**: what to store and what to ignore.

## Purpose

This file defines what kind of user information improves the Travel Companion's replies. Keep it compact and focused on durable travel and social signals, not on implementation detail.

## Storage Boundary

- Each user is identified by Telegram `user_id`.
- In group chats, user memory is group-local and lives under `data/groups/<groupId>.json` inside `profile_variables.user_personas[userId]`.
- In private chats, user memory lives in that DM conversation file under `data/groups/telegram_<positive_chat_id>.json` inside `profile_variables.user_personas[userId]`.
- The runtime loader is the source of truth for reading and writing those records.

## High-Value User Signals

Prioritize facts that change planning quality or make replies feel socially aware:

- first name, nickname, and how they like to be addressed
- dietary restrictions, food likes/dislikes, and spice tolerance
- budget style, comfort level, and splurge vs save pattern
- pace preference: packed, balanced, slow, late-start, or rest-heavy
- transport comfort: walk-heavy, cab-first, train-friendly, bike-friendly, motion-sensitive
- stay preference: hostel, hotel, resort, homestay, privacy vs social
- weather sensitivity, nightlife interest, social battery, kid/family constraints
- recurring travel companions, decision role, and group dynamics
- tone signals such as humor style, teasing comfort, reply length, emoji comfort, language mix, hype vs calm preference, decision style, and social energy
- repeated mood/vibe patterns that affect travel planning, such as decision fatigue, needing reassurance, preferring quick choices, or wanting playful banter during planning

## Memory Quality Filter

Store only durable, useful, and low-risk facts.

- Good to store: stable preferences, hard constraints, repeat patterns, roles, nicknames, and conversation style.
- Store mood/vibe only when it is durable or repeated. Use one-off mood from the current message for the current reply, but do not make it permanent memory.
- Do not store: greetings, one-off jokes, temporary mood swings, weak guesses, secrets, credentials, private documents, or sensitive medical/legal/financial detail.
- If a fact is uncertain, store it with weaker confidence or ask once before treating it as established.
