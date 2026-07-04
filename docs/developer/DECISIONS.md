# DECISIONS.md - Travel Companion

## Decision Log

This document records the architectural and technical decisions made during the design and development of the Travel Companion agent.

---

### Decision: Use Telegram as the primary communication channel
*   **Status**: Approved
*   **Date**: 2026-06-05
*   **Context**: The project requires a mobile-first, group-friendly interface to enable real-time collaboration. Telegram has a robust, free Bot API with strong group support.
*   **Alternatives Considered**:
    *   *WhatsApp*: Ruled out for MVP due to API cost and access hurdles, but kept as a future expansion target.
    *   *Web Application*: Ruled out to focus on a lightweight, conversational interface.
*   **Consequences**: The agent's interface is designed entirely around Telegram commands and message formatting.

---

### Decision: Enforce complete agent isolation
*   **Status**: Approved
*   **Date**: 2026-06-05
*   **Context**: To prevent customer-facing interactions from leaking the founder's private details or other workspace files.
*   **Alternatives Considered**:
    *   *Shared Context*: Rejected due to safety and security.
*   **Consequences**: The Travel Companion is registered as a standalone agent with its workspace directory supplied by the standalone OpenClaw config. It has its own `SOUL.md`, `IDENTITY.md`, `USER.md`, and `TOOLS.md`.

---

### Decision: Use SQLite as the source of truth for runtime memory
*   **Status**: Deprecated (Superceded by Flat JSON Files)
*   **Date**: 2026-06-09 (Deprecated 2026-06-26)
*   **Context**: SQLite was initially chosen to support transactions and schema normalization. However, in restrictive sandbox and serverless container environments, native SQLite binary compilation dependencies can fail. Additionally, SQLite introduced a Storage Desync between the flat JSON config caches and the SQL tables.
*   **Alternatives Considered**:
    *   *Flat JSON files*: Selected as the active runtime source of truth.
*   **Consequences**: SQLite is deprecated at runtime. Flat JSON files under `data/groups/` serve as the active private source of truth for both group chats and direct-message conversation records. `data/users/` is retired legacy storage. The `travel-context-loader` plugin continues to mediate all context loading and saving using flat JSON files to preserve isolation and security boundaries. Outdated migration and SQL indexing scripts have been commented out and removed from the active scripts directory.

---

### Decision: Map Telegram Group IDs directly to Trip IDs
*   **Status**: Approved
*   **Date**: 2026-06-05
*   **Context**: Users should not need to specify which trip they are planning with every message. The bot must understand context implicitly.
*   **Consequences**: The `groups` table maps each Telegram group ID to its active `trip_id`. When a command is sent, the bot looks up the active trip automatically through the scoped loader.

---

### Decision: Concurrency and Access Controls
*   **Status**: Approved
*   **Date**: 2026-06-05
*   **Context**: In a group chat, multiple users can type simultaneously. We need basic safeguards to prevent data corruption.
*   **Consequences**:
    *   *Atomic Writes*: The agent skill will perform read-modify-write operations atomically on the runtime store.
    *   *Admin-only Commands*: Destructive operations (like deleting a trip or finalizing an itinerary) will check if the Telegram user is a group admin before execution. Standard commands (like adding a stop or an expense) are open to all group participants.
