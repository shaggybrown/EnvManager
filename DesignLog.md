# EnvManager Design Log

Purpose: capture architectural and design decisions over time so project intent survives context loss and handoffs.

## How to use this log

- Add a new dated entry for any meaningful design change.
- Keep entries additive; do not rewrite history.
- Include: scope, rationale, decision, impact, and follow-ups.
- Reference touched files and API paths when relevant.

## Entry Template

```md
## [YYYY-MM-DD] Title
- Type: Baseline | Design Change | Refactor | UX Change | Infra
- Scope: (what areas/components)
- Rationale: (why this decision/change)
- Decision: (what was chosen)
- Impact:
  - (behavioral/system impact)
- Files:
  - /absolute/path/to/file
- Follow-ups:
  - (optional)
```

## [2026-02-18] Baseline MVP architecture and UI
- Type: Baseline
- Scope: full project bootstrapping (backend API, data model, frontend topology UI)
- Rationale: deliver a clean EnvManager MVP with no legacy Medicare/CRM/admin artifacts and support both root and base-path hosting.
- Decision:
  - Use a single plain Node.js `http` server (`/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js`) to serve API and static frontend.
  - Persist MVP state in JSON file storage (`/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json`) with entities: `teams`, `environments`, `links`, `bookings`, `statusEvents`, `usageEvents`.
  - Implement snapshot computation server-side in `GET /api/envmesh?at=<iso>`.
  - Derive environment status from latest status event plus active bookings; derive usage from latest usage event or inferred usage when bookings are active.
  - Implement topology map in plain JS with absolute-position environment cards, SVG directional links, drag-drop persistence via `PATCH /api/envmesh/environments/:id`.
  - Implement booking overlap rejection per environment on create.
  - Implement optional base-path support via `BASE_PATH` env var (e.g., `/mp`) for cPanel-style deployment.
- Impact:
  - MVP runs with `npm start` on port `8787` and supports both `/` and `/<basePath>` deployments.
  - Frontend and backend are tightly coupled but intentionally minimal for fast iteration.
  - JSON file persistence is simple but single-node and not concurrency-safe for high write contention.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md
- Follow-ups:
  - Add stronger validation and optional pagination/filtering as data volume grows.
  - Consider migrating persistence from JSON file to DB once collaboration or scale increases.

## [2026-02-18] Environment lock/unlock edit flow
- Type: UX Change
- Scope: environment cards, side panel details editor, environment patch API
- Rationale: prevent accidental environment metadata edits while still allowing quick inline updates when intentionally unlocked.
- Decision:
  - Add per-card padlock control with two states: locked (`🔒`) and unlocked (`🔓`).
  - Populate a dedicated side-panel environment details form from the selected environment.
  - Keep details form read-only while locked; allow editing only when the selected environment is unlocked.
  - After successful details save, automatically relock that environment.
  - Keep drag-save behavior silent for successful coordinate updates (error toast only).
  - Expand `PATCH /api/envmesh/environments/:id` to support metadata fields (`name`, `location`, `platform`, `accountTier`, `teamId`) in addition to coordinates.
- Impact:
  - Editing is now an explicit action and safer from accidental changes.
  - Environment metadata updates no longer require separate create/delete workflows.
  - Dragging cards is less noisy in UI due to removed success toast.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js
- Follow-ups:
  - Optionally add explicit lock state indicator in side panel header for faster scanability.

## [2026-02-18] Scrum team management (add/edit)
- Type: Design Change
- Scope: team administration in side panel, team API surface, team validation behavior
- Rationale: users need to maintain Scrum teams directly in the app so environment and booking assignment data stays current.
- Decision:
  - Add new team endpoints:
    - `POST /api/envmesh/teams`
    - `PATCH /api/envmesh/teams/:id`
  - Enforce trimmed non-empty team names and case-insensitive duplicate-name rejection.
  - Add a `Scrum Teams` side-panel section with:
    - `Add Team` form.
    - Inline editable list of existing teams with per-row save action.
  - Keep existing environment/booking team selectors synchronized from snapshot data after each team mutation.
- Impact:
  - Team catalog can be maintained without seed file edits.
  - Team renames immediately flow to environment details and booking forms.
  - Duplicate team naming is prevented at API layer.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md
- Follow-ups:
  - Optional future support for deleting teams with dependency safety checks.

## [2026-02-18] Side-menu settings architecture + PI planning model
- Type: Design Change
- Scope: frontend information architecture, configuration entities, PI scheduling logic, new API endpoints
- Rationale: configuration workflows (teams, members, activities, PI calendar) should be maintained in dedicated screens instead of mixed into operations forms.
- Decision:
  - Add left side-menu navigation with separate screens for:
    - Operations (topology, bookings, environment editing)
    - Scrum Teams
    - Team Members
    - Test Activities
    - PI Calendar
  - Extend data model with `teamMembers`, `testActivities`, `piCalendars`.
  - Extend `GET /api/envmesh` payload to include all settings entities for one-request hydration.
  - Add settings endpoints:
    - `POST/PATCH /api/envmesh/team-members`
    - `POST/PATCH /api/envmesh/test-activities`
    - `POST/PATCH /api/envmesh/pi-calendars`
  - Implement PI generation rule:
    - Selected `startDate` is Sprint 0 Day 1.
    - Sprints 0-4 are 14 days each.
    - Hardening Sprint is 14 days.
    - PI gap is 7 days.
  - Permit individual updates after creation by allowing patch updates to each phase row and gap dates.
- Impact:
  - Operational tasks and configuration tasks are now clearly separated in UI.
  - Scrum metadata can be maintained without modifying seed files directly.
  - PI timelines can be created rapidly from a single date and manually adjusted when needed.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md
- Follow-ups:
  - Add delete/archive semantics with dependency checks for teams/members/activities/PI entries.
  - Add stronger constraints for phase ordering/overlap in PI edits.

## [2026-02-18] Delete semantics and referential integrity rules
- Type: Design Change
- Scope: settings delete operations across teams, members, activities, and PI calendar
- Rationale: users need destructive actions (delete sprint/PI and other config entities) while preventing data corruption from orphan references.
- Decision:
  - Add delete endpoints for teams, team members, test activities, PI calendars, and PI phases.
  - Enforce referential integrity checks:
    - Team delete blocked when referenced by environments, bookings, or team members.
    - Test activity delete blocked when referenced by existing bookings.
  - Return conflict (`409`) with clear reason for blocked deletes.
  - Expose delete actions in UI with confirmation prompts.
- Impact:
  - Users can remove entire PI plans or individual sprint phases directly.
  - Referential integrity is protected at API layer for destructive operations.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md
- Follow-ups:
  - Add dependency preview before delete (show what references block deletion).

## [2026-02-18] Collapsible PI cards
- Type: UX Change
- Scope: PI calendar screen interaction model
- Rationale: PI list becomes easier to scan when plans can be expanded/collapsed.
- Decision:
  - Render each PI entry as a collapsible `details/summary` card.
  - Keep first PI expanded by default and allow user-controlled expansion for others.
- Impact:
  - Better readability for multiple PI plans.
  - Lower visual clutter while preserving per-phase edit/delete controls.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css
- Follow-ups:
  - Persist expanded/collapsed state across refreshes if needed.

## [2026-02-18] Maintainability comment standard
- Type: Design Change
- Scope: backend and frontend code documentation conventions
- Rationale: improve handoff quality and reduce onboarding friction for future coding agents and maintainers.
- Decision:
  - Add focused inline comments and section-level notes around non-obvious logic.
  - Avoid comment noise on self-explanatory code paths.
  - Prioritize documentation for:
    - snapshot derivation logic
    - PI schedule generation logic
    - lock-gated editing rules
    - referential-integrity delete checks
    - partial update flows (row-level PI phase edits)
- Impact:
  - Core behavior and constraints are easier to understand during maintenance.
  - Future changes can be made with lower risk of semantic regressions.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
- Follow-ups:
  - Continue this comment standard for all new complex features.
