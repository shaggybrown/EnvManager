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
- `POST /api/envmesh/pi-calendars`
- `PATCH /api/envmesh/pi-calendars/:id`
- `DELETE /api/envmesh/pi-calendars/:id`
- `DELETE /api/envmesh/pi-calendars/:id/phases/:phaseId`
- `POST /api/envmesh/environments`
- `PATCH /api/envmesh/environments/:id`
- `POST /api/envmesh/links`
- `DELETE /api/envmesh/links/:id`
- `POST /api/envmesh/bookings`
- `PATCH /api/envmesh/bookings/:id`

When base-path hosting is enabled, endpoints are prefixed (for example `BASE_PATH=/mp` => `/mp/api/health`).

## Data model

Seed data lives in `/Users/david/Library/CloudStorage/OneDrive-Personal/Coding/EnvManager/data/store.json` and includes:

- `teams`
- `teamMembers`
- `testActivities`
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
- Status is derived from latest status events + active bookings.
- Usage is derived from latest usage events, or inferred when a booking is active.
- Booking creation rejects overlaps on the same environment.
- Link creation rejects self-links and duplicates.
- Side menu provides dedicated settings screens for Scrum Teams, Team Members, Test Activities, and PI Calendar.
- PI Calendar can be created from one selected start date (Sprint 0 Day 1). Tool auto-generates Sprint 0-4 + Hardening Sprint (2 weeks each) and a 1-week PI gap.
- Each PI phase and gap can be edited individually after creation.
- PI and individual sprint phases can be deleted from PI Calendar.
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
