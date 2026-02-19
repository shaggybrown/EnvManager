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
- For every new feature, add an acceptance criteria block in `Acceptance Criteria` section below.
- Tag each criterion with validation layer: `[unit]`, `[api]`, and/or `[ui]`.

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
| ENV-019 | PI calendar generation and phase-level editing | implemented | 2026-02-19 | Creates PI plans from start date using 10 business-day sprints (Mon-Fri, holidays ignored), next sprint starts following Monday, plus 1-work-week gap; supports individual phase/gap edits. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json` |
| ENV-020 | Deletion workflows with referential-integrity safeguards | implemented | 2026-02-18 | Supports deleting PI calendars and individual phases; adds guarded deletes for teams/members/activities with conflict errors when referenced. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md` |
| ENV-021 | Collapsible PI calendar cards | implemented | 2026-02-18 | PI entries are collapsible/expandable for easier navigation when multiple PI plans exist. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css` |
| ENV-022 | Inline code documentation for core logic | implemented | 2026-02-18 | Added focused comments for scheduling, snapshot computation, edit-lock rules, and referential-integrity deletion behavior. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js` |
| ENV-023 | Test coverage policy (unit + API + Playwright) | implemented | 2026-02-19 | Baseline automated suites now exist and are executable via `npm test`; Playwright UI coverage expanded to validate operations and settings CRUD flows end-to-end. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/playwright.config.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/package.json` |
| ENV-024 | Snapshot sprint selector (PI Name - Sprint) | implemented | 2026-02-19 | Adds sprint selector in snapshot controls with `<PI Name> - <Sprint>` labels; selecting a sprint sets snapshot datetime to sprint start and resets offset. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/ui/envmanager.ui.spec.js` |
| ENV-025 | Help screen and hover tips for core controls | implemented | 2026-02-19 | Adds dedicated Help screen in side menu with snapshot intent guidance and terminology; adds native hover tooltips on key controls and actions. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/ui/envmanager.ui.spec.js` |
| ENV-026 | Link lifecycle management (edit and remove) | implemented | 2026-02-19 | Supports inline link update and delete in UI, backed by `PATCH /api/envmesh/links/:id` and delete endpoint. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests` |
| ENV-027 | Application catalog + environment assignment | implemented | 2026-02-19 | Adds application settings screen (add/edit/delete), referential-integrity delete checks, and environment-level application assignment. | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json` |
| ENV-028 | Topology filtering by application, test type, and hosting | implemented | 2026-02-19 | Adds top-bar filters to display environments by assigned application/test activity and hosting (`cloud`/`on-prem`). | `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/lib/envFilters.js`, `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests` |

## Acceptance Criteria

### Template (use for every new feature)
- `AC-<feature-id>-01` `[unit|api|ui]`: <clear expected behavior>
- `AC-<feature-id>-02` `[unit|api|ui]`: <clear expected behavior>

### ENV-023
- `AC-ENV-023-01` `[docs]`: Project conventions require unit, API, and Playwright coverage for meaningful changes.
- `AC-ENV-023-02` `[docs]`: Feature process requires explicit acceptance criteria for newly added features.
- `AC-ENV-023-03` `[process]`: Features only move to `implemented` when acceptance criteria are satisfied or a temporary exception is recorded.

### ENV-001
- `AC-ENV-001-01` `[ui]`: Topology screen renders environment cards with core metadata fields.
- `AC-ENV-001-02` `[api]`: `GET /api/envmesh` returns environments with derived status/usage fields.

### ENV-002
- `AC-ENV-002-01` `[api]`: Link create endpoint accepts valid directional links and rejects duplicates/self-links.
- `AC-ENV-002-02` `[ui]`: Link labels are visible between connected environment cards.

### ENV-003
- `AC-ENV-003-01` `[ui]`: Dragging an environment card updates its visual position.
- `AC-ENV-003-02` `[api]`: Position updates persist via `PATCH /api/envmesh/environments/:id`.

### ENV-004
- `AC-ENV-004-01` `[ui]`: Snapshot datetime and day offset controls trigger refreshed snapshot state.
- `AC-ENV-004-02` `[api]`: `GET /api/envmesh?at=<iso>` returns state for requested timestamp.

### ENV-005
- `AC-ENV-005-01` `[api]`: Overlapping bookings on the same environment are rejected with `409`.

### ENV-006
- `AC-ENV-006-01` `[api]`: Snapshot payload includes `bookingsNear` around selected snapshot time.
- `AC-ENV-006-02` `[ui]`: Bookings near snapshot are displayed in Operations side panel.

### ENV-007
- `AC-ENV-007-01` `[api]`: Environment status is derived from status events and active bookings.

### ENV-008
- `AC-ENV-008-01` `[api]`: Environment usage is derived from usage events or inferred when booking is active.

### ENV-009
- `AC-ENV-009-01` `[api]`: Health endpoint returns `ok=true` and project name.
- `AC-ENV-009-02` `[api]`: Environment, link, and booking CRUD endpoints function with validation.

### ENV-010
- `AC-ENV-010-01` `[api]`: With `BASE_PATH` configured, API responds under prefixed routes (for example `/mp/api/health`).

### ENV-014
- `AC-ENV-014-01` `[ui]`: Environment details form is disabled when selected card is locked.
- `AC-ENV-014-02` `[ui]`: Unlocking enables edit; successful save auto-locks the card again.

### ENV-015
- `AC-ENV-015-01` `[api]`: Teams can be created and renamed via team endpoints.
- `AC-ENV-015-02` `[ui]`: Scrum Teams settings screen supports add and inline update.

### ENV-016
- `AC-ENV-016-01` `[ui]`: Side menu switches across Operations and settings screens.
- `AC-ENV-016-02` `[api]`: Snapshot payload hydrates settings entities for screen rendering.

### ENV-017
- `AC-ENV-017-01` `[api]`: Team members can be created, patched, and deleted.
- `AC-ENV-017-02` `[ui]`: Team Members screen supports inline edits and save actions.

### ENV-018
- `AC-ENV-018-01` `[api]`: Test activities can be created/updated/deleted, with duplicate-name protection.
- `AC-ENV-018-02` `[api]`: Deleting a test activity referenced by bookings is blocked.

### ENV-019
- `AC-ENV-019-01` `[unit]`: PI plan generation creates Sprint 0-4 + Hardening where each sprint is 10 business days (Mon-Fri, holidays ignored).
- `AC-ENV-019-02` `[unit]`: For `startDate=2026-02-02`, Sprint 0 ends `2026-02-13` and Sprint 1 starts `2026-02-16`.
- `AC-ENV-019-03` `[api]`: PI calendar create/patch returns generated schedule using business-day sprint boundaries.
- `AC-ENV-019-04` `[ui]`: PI settings screen allows editing individual phase and gap dates.

### ENV-020
- `AC-ENV-020-01` `[api]`: Teams cannot be deleted while referenced by environments/bookings/team-members.
- `AC-ENV-020-02` `[api]`: PI and PI-phase deletion endpoints remove records when constraints are satisfied.

### ENV-021
- `AC-ENV-021-01` `[ui]`: PI cards are collapsible/expandable per entry.

### ENV-022
- `AC-ENV-022-01` `[docs]`: Non-obvious backend/frontend logic includes maintainability-focused inline comments.

### ENV-024
- `AC-ENV-024-01` `[ui]`: Snapshot controls include sprint options labeled `<PI Name> - <Sprint Name>`.
- `AC-ENV-024-02` `[ui]`: Selecting a sprint sets snapshot datetime to sprint start and resets day offset label to `0d`.

### ENV-025
- `AC-ENV-025-01` `[ui]`: Side menu exposes a Help screen with snapshot intent guidance and environment-card terminology.
- `AC-ENV-025-02` `[ui]`: Key snapshot controls expose hover tips (`title`) for quick inline guidance.

### ENV-026
- `AC-ENV-026-01` `[api]`: Existing links can be patched without allowing self-link or duplicate collisions.
- `AC-ENV-026-02` `[ui]`: Link manager supports inline save and delete of links.

### ENV-027
- `AC-ENV-027-01` `[api]`: Applications can be created/updated/deleted with delete blocked while referenced by environments.
- `AC-ENV-027-02` `[ui]`: Applications screen supports add/edit/delete flow and environments can be assigned applications.

### ENV-028
- `AC-ENV-028-01` `[unit]`: Environment filter logic applies application, test activity, and hosting as conjunctive filters.
- `AC-ENV-028-02` `[ui]`: Topology map updates displayed environment cards when application/test type/hosting filters are changed.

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
- Added ENV-023 testing policy requirement (unit, API, Playwright).

## [2026-02-19]
- Backfilled acceptance criteria for completed implemented features (ENV-001 through ENV-022).
- Implemented automated unit, API, and Playwright UI tests with mapped AC IDs.
- Updated ENV-023 to `implemented` after test suite scaffolding and execution.
- Expanded Playwright suite to broader settings and operations workflows (9 passing UI tests).
- Corrected ENV-019 sprint model per clarified requirement: 10 business-day sprints with following-Monday start cadence.
- Added ENV-024 sprint selector in snapshot controls using PI/sprint naming.
- Added ENV-025 Help screen and hover tips for key controls/actions.
- Added ENV-026 link edit/remove workflow with API and UI coverage.
- Added ENV-027 application catalog and environment assignment workflow.
- Added ENV-028 environment filtering controls (application, test type, hosting).
