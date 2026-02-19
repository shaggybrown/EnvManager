# EnvManager Feature Log

Purpose: track feature lifecycle and current state to support continuity across sessions and coding agents.

## Status model

- `implemented`: complete and working in current codebase.
- `in_progress`: partially implemented.
- `planned`: intended but not yet implemented.
- `deferred`: intentionally postponed.

## How to update

- Add new features to the table as they are introduced.
- Update `Status`, `Last Updated`, and `Notes` when behavior changes.
- If a feature is superseded, keep history in the Change Log section below.

## Feature Register

| ID | Feature | Status | Last Updated | Notes | Primary Files |
|---|---|---|---|---|---|
| ENV-001 | Environment topology map with cards and metadata | implemented | 2026-02-18 | Cards display name/location/platform/account tier/team/derived status+usage. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html` |
| ENV-002 | Directional environment links with labels | implemented | 2026-02-18 | SVG arrows with link label rendering and create/delete APIs. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-003 | Drag-drop node positioning with persistence | implemented | 2026-02-18 | Pointer drag updates node coordinates and persists via PATCH endpoint; successful saves are silent. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-004 | Snapshot/time controls (datetime + day offset) | implemented | 2026-02-18 | Snapshot query drives environment/bookings view at selected time. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-005 | Booking creation with overlap detection | implemented | 2026-02-18 | Rejects overlapping booking windows for same environment (`409`). | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js` |
| ENV-006 | Bookings near snapshot display | implemented | 2026-02-18 | Shows bookings near selected snapshot window and allows status patching. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-007 | Status derivation from events + bookings | implemented | 2026-02-18 | Computes `down` / `in-use` / event status / `unknown` in snapshot response. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-008 | Usage derivation from usage events or inferred activity | implemented | 2026-02-18 | Uses latest usage event; infers default usage when booking active. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-009 | CRUD APIs for environments/links/bookings | implemented | 2026-02-18 | Endpoints match MVP contract and include basic validation rules. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-010 | Optional base-path hosting (e.g., `/mp`) | implemented | 2026-02-18 | `BASE_PATH` prefixes both frontend and API routes. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js` |
| ENV-014 | Padlock-gated environment detail editing | implemented | 2026-02-18 | Card padlock toggles lock/unlock. Side-panel details are editable only when unlocked, and auto-lock after update. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-015 | Scrum team add/edit management | implemented | 2026-02-18 | Add team and edit team names from side panel; synchronized selectors; duplicate names blocked. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js` |
| ENV-016 | Side-menu navigation with dedicated settings screens | implemented | 2026-02-18 | Introduces Operations + Settings screens to separate runtime operations from configuration management. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js` |
| ENV-017 | Team member management (add/edit) | implemented | 2026-02-18 | Supports team member CRUD-lite (create and update) with team assignment in settings screen. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json` |
| ENV-018 | Test activity catalog management (add/edit) | implemented | 2026-02-18 | Supports configurable test activity names/descriptions with duplicate-name protection. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json` |
| ENV-019 | PI calendar generation and phase-level editing | implemented | 2026-02-18 | Creates PI plans from start date (Sprint 0-4 + Hardening, 2 weeks each + 1-week gap) and allows individual phase/gap edits. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json` |
| ENV-020 | Deletion workflows with referential-integrity safeguards | implemented | 2026-02-18 | Supports deleting PI calendars and individual phases; adds guarded deletes for teams/members/activities with conflict errors when referenced. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md` |
| ENV-021 | Collapsible PI calendar cards | implemented | 2026-02-18 | PI entries are collapsible/expandable for easier navigation when multiple PI plans exist. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css` |
| ENV-022 | Inline code documentation for core logic | implemented | 2026-02-18 | Added focused comments for scheduling, snapshot computation, edit-lock rules, and referential-integrity deletion behavior. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js` |

## Planned Backlog (initial)

| ID | Feature | Status | Notes |
|---|---|---|---|
| ENV-011 | Stronger request validation and schema checks | planned | Add field constraints and normalized error payloads. |
| ENV-012 | Persistent audit trail for bookings and topology changes | planned | Track who/when changed bookings, links, and coordinates. |
| ENV-013 | Multi-user-safe persistence layer | planned | Replace JSON-file writes with DB-backed storage. |

## Change Log

## [2026-02-18]
- Initialized feature register from baseline MVP implementation.
- Added ENV-014 lock/unlock environment editing workflow.
- Updated ENV-003 behavior notes to reflect silent successful position saves.
- Added ENV-015 Scrum team add/edit management.
- Added ENV-016 side-menu settings navigation model.
- Added ENV-017 team member management.
- Added ENV-018 test activity catalog management.
- Added ENV-019 PI calendar generation and individual phase editing.
- Added ENV-020 deletion workflows with referential-integrity checks.
- Added ENV-021 collapsible PI card behavior.
- Added ENV-022 maintainability-focused inline code documentation.
