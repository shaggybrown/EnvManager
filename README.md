# EnvManager

EnvManager is a minimal web app for managing test environments across cloud and on-prem infrastructure. It supports topology visualization, snapshot/time controls, booking management, derived status/utilization, and settings administration screens.

## Stack

- Frontend: plain `HTML/CSS/JS`
- Backend: `Node.js` (built-in `http` module, no framework)
- Single server: serves UI + API on port `8787`

## Run locally

1. Install dependencies (none required beyond Node.js).
2. Start the app:

```bash
npm start
```

3. Open:

- Root hosting: `http://localhost:8787`
- Optional base-path hosting (`/mp` example):

```bash
BASE_PATH=/mp npm start
```

Then open `http://localhost:8787/mp`.

## Scripts

- `npm start` - runs EnvManager server
- `npm run check` - syntax checks for backend and frontend JS
- `npm run test:unit` - unit tests (Node test runner)
- `npm run test:api` - API/integration tests (Node test runner + isolated temp data)
- `npm run test:ui` - Playwright UI tests
- `npm test` - run all test suites
- `npm run report:playwright` - open Playwright HTML report
- `npm run report:allure` - generate Allure HTML report from `allure-results` (requires Java)
- `npm run report:allure:open` - open generated Allure report

## API

- `GET /api/health`
- `GET /api/envmesh?at=<iso>`
- `POST /api/envmesh/teams`
- `PATCH /api/envmesh/teams/:id`
- `DELETE /api/envmesh/teams/:id`
- `POST /api/envmesh/team-members`
- `PATCH /api/envmesh/team-members/:id`
- `DELETE /api/envmesh/team-members/:id`
- `POST /api/envmesh/test-activities`
- `PATCH /api/envmesh/test-activities/:id`
- `DELETE /api/envmesh/test-activities/:id`
- `POST /api/envmesh/applications`
- `PATCH /api/envmesh/applications/:id`
- `DELETE /api/envmesh/applications/:id`
- `POST /api/envmesh/pi-calendars`
- `PATCH /api/envmesh/pi-calendars/:id`
- `DELETE /api/envmesh/pi-calendars/:id`
- `DELETE /api/envmesh/pi-calendars/:id/phases/:phaseId`
- `POST /api/envmesh/environments`
- `PATCH /api/envmesh/environments/:id`
- `POST /api/envmesh/links`
- `PATCH /api/envmesh/links/:id`
- `DELETE /api/envmesh/links/:id`
- `POST /api/envmesh/bookings`
- `PATCH /api/envmesh/bookings/:id`

When base-path hosting is enabled, endpoints are prefixed (for example `BASE_PATH=/mp` => `/mp/api/health`).

## Data model

Seed data lives in `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json` and includes:

- `teams`
- `teamMembers`
- `testActivities`
- `applications`
- `piCalendars`
- `environments`
- `links`
- `bookings`
- `statusEvents`
- `usageEvents`

Mutations (create/update/delete) persist back to the same JSON file.

## Behavior Notes

- Environment topology map renders cards + directional links with labels.
- Card drag-drop persists coordinates via `PATCH /api/envmesh/environments/:id`.
- Snapshot uses datetime selector + day offset slider.
- Snapshot also supports sprint selection (`<PI Name> - <Sprint>`) to jump to sprint start dates quickly.
- Snapshot intent: present computed environment state (status, usage, bookings-near) at the selected point in time.
- Status is derived from latest status events + active bookings.
- Usage is derived from latest usage events, or inferred when a booking is active.
- Booking creation rejects overlaps on the same environment.
- Link creation rejects self-links and duplicates.
- Side menu provides dedicated settings screens for Scrum Teams, Team Members, Test Activities, and PI Calendar.
- Side menu includes Applications management for add/edit/delete workflows.
- Environment details include assignable Applications and Test Types.
- Link manager supports inline edit and delete for existing links.
- Top-bar filters support slicing visible topology by Application, assigned Test Type, and Hosting (`cloud` or `on-prem`).
- PI Calendar can be created from one selected start date (Sprint 0 Day 1). Tool auto-generates Sprint 0-4 + Hardening Sprint as 10 business-day sprints (Mon-Fri, holidays ignored), with each next sprint starting on the following Monday, plus a 1-work-week PI gap.
- Each PI phase and gap can be edited individually after creation.
- PI and individual sprint phases can be deleted from PI Calendar.
- Help screen is available from side menu and documents key concepts (including snapshot behavior and "environment cards" naming).
- Core controls/actions include hover tips (`title`) for inline guidance.
- Delete operations enforce referential integrity checks where needed (for example, teams referenced by environments/bookings/members cannot be deleted).

## Project Conventions (Carry Forward)

These are persistent working rules for future sessions and maintainers.

1. Keep design history in `DesignLog.md`.
- Add a new dated entry for meaningful design/architecture/UX decisions.
- Capture rationale, decision, impact, files touched, and follow-ups.

2. Keep feature lifecycle in `FeatureLog.md`.
- Add/update feature IDs and status (`implemented`, `in_progress`, `planned`, `deferred`).
- Record changes in the feature change log when behavior/state changes.

3. Add maintainability-focused code comments.
- Use concise inline/section comments for non-obvious logic and constraints.
- Prioritize comments around scheduling logic, derived-state computation, referential-integrity rules, and complex update flows.
- Avoid noisy comments on self-explanatory code.

4. Treat referential integrity as a default design rule.
- For delete operations, block deletion when entities are still referenced.
- Return clear errors explaining what reference prevents deletion.

5. Write tests for all meaningful changes.
- Unit tests for pure logic and utility behavior.
- API/integration tests for endpoints, validation, and persistence behavior.
- UI end-to-end tests using Playwright for user-facing workflows.
- New feature work is not considered complete without corresponding tests (or an explicitly documented temporary exception).

6. Require acceptance criteria for every new feature.
- Every feature added to `FeatureLog.md` must include explicit acceptance criteria.
- Each criterion must identify the validation layer: `unit`, `api`, and/or `ui (playwright)`.
- Feature status should only move to `implemented` once acceptance criteria are satisfied or a temporary exception is documented.

7. Requirement-clarification fix workflow.
- If behavior is corrected due to misunderstood requirements:
  - review and clarify the affected feature entry in `FeatureLog.md`
  - create/update acceptance criteria for the clarified requirement
  - create/update tests for impacted layers (`unit`, `api`, `ui`) as appropriate
  - apply code fix
  - rerun impacted tests (or full suite) and record results in logs

## Test Reporting

- Playwright HTML report output: `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/playwright-report/index.html`
- Allure raw results output: `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/allure-results`

Allure note:
- `npm run report:allure` requires a local Java Runtime (JRE/JDK) to generate `/allure-report`.
