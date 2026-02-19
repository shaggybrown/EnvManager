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

## [2026-02-18] Test-first completion policy
- Type: Design Change
- Scope: delivery standards for all future feature and refactor work
- Rationale: ensure maintainability and regression safety across future sessions and agents.
- Decision:
  - Treat automated testing as a default completion requirement.
  - Require three layers where applicable:
    - unit tests for core logic
    - API/integration tests for endpoint behavior
    - UI end-to-end coverage using Playwright
  - If tests are temporarily deferred, document the exception and follow-up explicitly.
- Impact:
  - Changes are more reliable and easier to validate during handoffs.
  - Future work has a clear quality bar beyond syntax checks/manual smoke tests.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/DesignLog.md
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/FeatureLog.md
- Follow-ups:
  - Add baseline unit/API/Playwright test scaffolding in the next implementation pass.

## [2026-02-18] Acceptance-criteria requirement for features
- Type: Design Change
- Scope: feature definition and completion process
- Rationale: features need objectively testable completion conditions that map to the right test layer.
- Decision:
  - Require acceptance criteria for each newly added feature entry.
  - Criteria must specify validation layer where applicable: `unit`, `api`, and/or `ui (playwright)`.
  - Feature status should only advance to `implemented` once criteria pass or an explicit temporary exception is documented.
- Impact:
  - Feature scope and definition of done are clearer.
  - Testing strategy is aligned to behavior type by default.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/FeatureLog.md
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/DesignLog.md
- Follow-ups:
  - Backfill acceptance criteria for prior feature IDs where useful.

## [2026-02-19] Automated test architecture and reporting outputs
- Type: Design Change
- Scope: project-wide test execution, coverage layers, and result reporting
- Rationale: enforce the new quality bar with runnable automated coverage and auditable outputs.
- Decision:
  - Add three automated layers:
    - unit tests (`tests/unit`) for pure scheduling logic
    - API/integration tests (`tests/api`) using isolated temp data files and ephemeral server ports
    - Playwright UI tests (`tests/ui`) for critical user workflows
  - Add a Playwright config with:
    - built-in HTML report output (`playwright-report`)
    - Allure adapter output (`allure-results`)
  - Make server testable with env-overridable `PORT` and `DATA_FILE`.
  - Extract PI scheduling logic to `lib/piCalendar.js` for focused unit testing.
- Impact:
  - `npm test` now executes full unit + API + UI validation.
  - Test results are viewable directly via Playwright HTML report.
  - Allure raw results are generated; HTML generation requires local Java runtime.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/package.json
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/lib/piCalendar.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/playwright.config.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/unit/piCalendar.test.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/api/envmesh.api.test.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/ui/envmanager.ui.spec.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md
- Follow-ups:
  - Install Java locally when full Allure HTML generation is needed.
  - Expand UI test coverage to additional CRUD and delete/RI flows.

## [2026-02-19] Expanded Playwright acceptance coverage
- Type: Design Change
- Scope: UI test depth across Operations and Settings
- Rationale: increase direct UI validation against feature acceptance criteria and reduce regression risk in user workflows.
- Decision:
  - Extend Playwright suite beyond smoke checks to include:
    - topology and link rendering checks
    - snapshot control checks
    - lock/unlock environment edit flow
    - bookings create/status update flow
    - teams, team members, and test activities add/edit/delete flows
    - PI create/edit/delete and collapse behavior checks
- Impact:
  - More acceptance criteria are validated through real browser interactions.
  - UI regressions are more likely to be caught before merge/deploy.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/ui/envmanager.ui.spec.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/playwright.config.js
- Follow-ups:
  - Add visual-state assertions for drag interactions (currently covered mainly by API/persistence tests).

## [2026-02-19] PI sprint cadence correction (requirement clarification)
- Type: Design Change
- Scope: PI generation logic, acceptance criteria, test coverage, seed calendar data
- Rationale: prior implementation interpreted a sprint as 14 calendar days, but clarified requirement defines a sprint as 10 business days (Mon-Fri, holidays ignored) ending on second Friday when starting Monday.
- Decision:
  - Update PI generator to:
    - compute each sprint as 10 business days
    - start next sprint on the following Monday
    - keep hardening sprint on the same business-day cadence
    - model PI gap as one work week
  - Update acceptance criteria and tests to explicitly validate the clarified example:
    - `2026-02-02` start -> `2026-02-13` end, next sprint starts `2026-02-16`
  - Add persistent convention for requirement-clarification fixes:
    - update feature definitions/ACs
    - update tests
    - apply fix
    - rerun tests
- Impact:
  - PI schedules now align with expected sprint boundaries.
  - Clarification-driven fixes now have a defined execution workflow.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/lib/piCalendar.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/unit/piCalendar.test.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/FeatureLog.md
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/README.md
- Follow-ups:
  - Consider optional validation warning when PI start date is not a Monday.

## [2026-02-19] In-app help surface and hover-tip guidance
- Type: UX Change
- Scope: side-menu navigation, contextual guidance content, control-level usability hints
- Rationale: users requested clearer discoverability for snapshot behavior and control intent without requiring separate docs.
- Decision:
  - Add a dedicated `Help` screen in side menu navigation.
  - Document snapshot intent directly in-app: the selected datetime/sprint/offset drives computed state (status, usage, bookings-near) at a point in time.
  - Standardize "environment cards" terminology in help content for map objects.
  - Add native hover tips (`title`) to key snapshot controls and generated settings actions (save/delete/rebuild/phase actions).
- Impact:
  - New users can understand snapshot behavior and terminology without leaving the app.
  - Core controls now self-describe through lightweight, always-available hints.
  - Guidance is preserved in code and testable via Playwright assertions.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/styles.css
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/ui/envmanager.ui.spec.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/FeatureLog.md
- Follow-ups:
  - Expand hover-tip coverage for any newly added settings controls by default.

## [2026-02-19] Dependency management expansion: links, applications, and topology filters
- Type: Design Change
- Scope: environment dependency lifecycle, application domain model, operations filtering controls
- Rationale: users need to maintain mostly standalone environments while still managing explicit dependencies and quickly scoping the map by application/test intent/hosting location.
- Decision:
  - Add link editing API and UI:
    - `PATCH /api/envmesh/links/:id` with existing duplicate/self-link protections.
    - Inline link manager in Operations panel for save/delete actions.
  - Add `applications` entity with CRUD endpoints and referential-integrity delete checks.
  - Extend environment model with assignment fields:
    - `applicationIds[]`
    - `testActivityIds[]`
    - `hosting` (`cloud` | `on-prem`)
  - Extend snapshot payload with `applications` and derived `applicationNames`/`testActivityNames`.
  - Add top-bar map filters:
    - application
    - assigned test type
    - hosting
    - Filters apply conjunctively and redraw map + links.
- Impact:
  - Users can maintain dependency links over time instead of delete/recreate.
  - Application-to-environment relationships become first-class and enforceable.
  - Map can be narrowed to SIT/application/hosting slices for planning and analysis.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/server.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/lib/envFilters.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/api/envmesh.api.test.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/ui/envmanager.ui.spec.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/unit/envFilters.test.js
- Follow-ups:
  - Consider explicit relation table (`environmentApplications`) if assignments require metadata/history.

## [2026-02-19] Snapshot sprint selector
- Type: UX Change
- Scope: snapshot controls in Operations header
- Rationale: users need to move quickly to a sprint-specific snapshot without manually entering date/time.
- Decision:
  - Add sprint dropdown next to snapshot datetime controls.
  - Populate options from PI calendar phases as `<PI Name> - <Sprint Name>`.
  - Selecting a sprint sets snapshot datetime to the sprint start date and resets day offset to `0d`.
  - Keep custom datetime path available via default `Custom Date/Time` option.
- Impact:
  - Faster sprint-based navigation for snapshot reviews.
  - Keeps existing datetime and offset controls for ad-hoc timeline analysis.
- Files:
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/index.html
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/public/app.js
  - /Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/tests/ui/envmanager.ui.spec.js
- Follow-ups:
  - Optionally auto-select sprint based on manually chosen snapshot date.
