const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { buildPiPlan, validatePiPhases, isDateOnly } = require('./lib/piCalendar');

const PORT = Number(process.env.PORT || 8787);
const PROJECT_NAME = 'EnvManager';
const DATA_FILE = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(__dirname, 'data', 'store.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const rawBasePath = (process.env.BASE_PATH || '').trim();
const BASE_PATH = normalizeBasePath(rawBasePath);

let store = loadStore();

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;

    if (!isWithinBasePath(pathname)) {
      return notFound(res);
    }

    const appPath = stripBasePath(pathname);

    if (appPath.startsWith('/api/')) {
      return handleApi(req, res, appPath, reqUrl);
    }

    if (appPath === '/' || appPath === '/index.html') {
      return serveIndex(res);
    }

    return serveStatic(appPath, res);
  } catch (error) {
    sendJson(res, 500, { error: 'Unexpected server error', details: error.message });
  }
});

server.listen(PORT, () => {
  const publicUrl = BASE_PATH ? `http://localhost:${PORT}${BASE_PATH}` : `http://localhost:${PORT}`;
  console.log(`[${PROJECT_NAME}] running on port ${PORT}`);
  console.log(`[${PROJECT_NAME}] base path: ${BASE_PATH || '/'} (${publicUrl})`);
});

function normalizeBasePath(input) {
  if (!input || input === '/') {
    return '';
  }
  const trimmed = input.replace(/\/+$/, '');
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function isWithinBasePath(pathname) {
  if (!BASE_PATH) {
    return true;
  }
  return pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`);
}

function stripBasePath(pathname) {
  if (!BASE_PATH) {
    return pathname;
  }
  if (pathname === BASE_PATH) {
    return '/';
  }
  return pathname.slice(BASE_PATH.length) || '/';
}

function normalizeStore(data) {
  // Defensive normalization keeps older seed files compatible as new entities are added.
  const normalized = { ...data };
  const expected = [
    'teams',
    'teamMembers',
    'testActivities',
    'applications',
    'piCalendars',
    'environments',
    'links',
    'bookings',
    'statusEvents',
    'usageEvents'
  ];
  for (const key of expected) {
    if (!Array.isArray(normalized[key])) {
      normalized[key] = [];
    }
  }
  normalized.environments = normalized.environments.map((env) => normalizeEnvironmentRecord(env));
  return normalized;
}

function inferHosting(platform, location) {
  const joined = `${String(platform || '')} ${String(location || '')}`.toLowerCase();
  if (joined.includes('on-prem') || joined.includes('dc') || joined.includes('vmware')) {
    return 'on-prem';
  }
  return 'cloud';
}

function normalizeEnvironmentRecord(env) {
  return {
    ...env,
    hosting: env.hosting === 'on-prem' || env.hosting === 'cloud' ? env.hosting : inferHosting(env.platform, env.location),
    applicationIds: Array.isArray(env.applicationIds) ? env.applicationIds.map((id) => String(id)) : [],
    testActivityIds: Array.isArray(env.testActivityIds) ? env.testActivityIds.map((id) => String(id)) : []
  };
}

function loadStore() {
  const source = fs.readFileSync(DATA_FILE, 'utf8');
  return normalizeStore(JSON.parse(source));
}

function persistStore() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2e6) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function notFound(res) {
  sendJson(res, 404, { error: 'Not found' });
}

function badRequest(res, message) {
  sendJson(res, 400, { error: message });
}

function conflict(res, message) {
  sendJson(res, 409, { error: message });
}

function getTeamMap() {
  return new Map(store.teams.map((team) => [team.id, team]));
}

function getEnvironmentMap() {
  return new Map(store.environments.map((env) => [env.id, env]));
}

function getApplicationMap() {
  return new Map(store.applications.map((application) => [application.id, application]));
}

function getTestActivityMap() {
  return new Map(store.testActivities.map((activity) => [activity.id, activity]));
}

function isBookingActiveAt(booking, atDate) {
  if (booking.status === 'canceled' || booking.status === 'done') {
    return false;
  }
  const start = new Date(booking.start);
  const end = new Date(booking.end);
  return start <= atDate && atDate < end;
}

function findLatestByTime(records, atDate) {
  let latest = null;
  for (const record of records) {
    const eventDate = new Date(record.at);
    if (eventDate <= atDate && (!latest || new Date(latest.at) < eventDate)) {
      latest = record;
    }
  }
  return latest;
}

function computeEnvironmentSnapshot(atDate) {
  const teamMap = getTeamMap();
  const applicationMap = getApplicationMap();
  const activityMap = getTestActivityMap();

  return store.environments.map((env) => {
    const activeBookings = store.bookings.filter(
      (booking) => booking.environmentId === env.id && isBookingActiveAt(booking, atDate)
    );
    const statusHistory = store.statusEvents.filter((event) => event.environmentId === env.id);
    const usageHistory = store.usageEvents.filter((event) => event.environmentId === env.id);

    const latestStatusEvent = findLatestByTime(statusHistory, atDate);
    const latestUsageEvent = findLatestByTime(usageHistory, atDate);

    // Snapshot state is computed from time-series signals and active booking overlays.
    const derivedStatus =
      latestStatusEvent && latestStatusEvent.status === 'down'
        ? 'down'
        : activeBookings.length > 0
          ? 'in-use'
          : latestStatusEvent
            ? latestStatusEvent.status
            : 'unknown';

    const derivedUsage = latestUsageEvent
      ? latestUsageEvent.usage
      : activeBookings.length > 0
        ? 65
        : 0;

    return {
      ...env,
      team: teamMap.get(env.teamId)?.name || 'Unknown team',
      applicationNames: (env.applicationIds || [])
        .map((appId) => applicationMap.get(appId)?.name)
        .filter(Boolean),
      testActivityNames: (env.testActivityIds || [])
        .map((activityId) => activityMap.get(activityId)?.name)
        .filter(Boolean),
      status: derivedStatus,
      usage: derivedUsage,
      activeBookingCount: activeBookings.length
    };
  });
}

function toIso(input) {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

function overlapsExistingBooking(newBooking) {
  const start = new Date(newBooking.start).getTime();
  const end = new Date(newBooking.end).getTime();

  return store.bookings.some((existing) => {
    if (existing.environmentId !== newBooking.environmentId) {
      return false;
    }
    if (existing.status === 'canceled') {
      return false;
    }

    const exStart = new Date(existing.start).getTime();
    const exEnd = new Date(existing.end).getTime();
    return start < exEnd && end > exStart;
  });
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function serveIndex(res) {
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  html = html.replace('__BASE_PATH__', BASE_PATH || '');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function serveStatic(appPath, res) {
  const cleanPath = appPath.replace(/^\/+/, '');
  const filePath = path.join(PUBLIC_DIR, cleanPath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    return notFound(res);
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return notFound(res);
  }

  const ext = path.extname(filePath).toLowerCase();
  const typeMap = {
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml'
  };

  res.writeHead(200, { 'Content-Type': typeMap[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

async function handleApi(req, res, appPath, reqUrl) {
  if (req.method === 'GET' && appPath === '/api/health') {
    return sendJson(res, 200, { ok: true, project: PROJECT_NAME, time: new Date().toISOString() });
  }

  if (req.method === 'GET' && appPath === '/api/envmesh') {
    const atQuery = reqUrl.searchParams.get('at');
    const atDate = atQuery ? new Date(atQuery) : new Date();

    if (Number.isNaN(atDate.getTime())) {
      return badRequest(res, 'Query parameter "at" must be a valid ISO timestamp');
    }

    const nearWindowMs = 12 * 60 * 60 * 1000;
    const snapshotTime = atDate.getTime();

    const bookingsNear = store.bookings.filter((booking) => {
      const start = new Date(booking.start).getTime();
      const end = new Date(booking.end).getTime();
      return Math.abs(start - snapshotTime) <= nearWindowMs || Math.abs(end - snapshotTime) <= nearWindowMs;
    });

    return sendJson(res, 200, {
      at: atDate.toISOString(),
      teams: store.teams,
      teamMembers: store.teamMembers,
      testActivities: store.testActivities,
      applications: store.applications,
      piCalendars: store.piCalendars,
      environments: computeEnvironmentSnapshot(atDate),
      links: store.links,
      bookingsNear,
      statusEvents: store.statusEvents,
      usageEvents: store.usageEvents
    });
  }

  if (req.method === 'POST' && appPath === '/api/envmesh/teams') {
    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const name = String(body.name || '').trim();
    if (!name) {
      return badRequest(res, 'Missing field: name');
    }

    const exists = store.teams.some((team) => String(team.name || '').trim().toLowerCase() === name.toLowerCase());
    if (exists) {
      return badRequest(res, 'Team name already exists');
    }

    const team = { id: generateId('team'), name };
    store.teams.push(team);
    persistStore();
    return sendJson(res, 201, team);
  }

  if (req.method === 'PATCH' && /^\/api\/envmesh\/teams\/[^/]+$/.test(appPath)) {
    const teamId = appPath.split('/').pop();
    const team = store.teams.find((item) => item.id === teamId);
    if (!team) {
      return notFound(res);
    }

    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    if (body.name !== undefined) {
      const nextName = String(body.name).trim();
      if (!nextName) {
        return badRequest(res, 'name cannot be empty');
      }
      const duplicate = store.teams.some(
        (item) => item.id !== teamId && String(item.name || '').trim().toLowerCase() === nextName.toLowerCase()
      );
      if (duplicate) {
        return badRequest(res, 'Team name already exists');
      }
      team.name = nextName;
    }

    persistStore();
    return sendJson(res, 200, team);
  }

  if (req.method === 'DELETE' && /^\/api\/envmesh\/teams\/[^/]+$/.test(appPath)) {
    const teamId = appPath.split('/').pop();
    const team = store.teams.find((item) => item.id === teamId);
    if (!team) {
      return notFound(res);
    }

    // Referential integrity: a team cannot be deleted while referenced elsewhere.
    const envRef = store.environments.some((env) => env.teamId === teamId);
    if (envRef) {
      return conflict(res, 'Cannot delete team: referenced by environments');
    }

    const bookingRef = store.bookings.some((booking) => booking.teamId === teamId);
    if (bookingRef) {
      return conflict(res, 'Cannot delete team: referenced by bookings');
    }

    const memberRef = store.teamMembers.some((member) => member.teamId === teamId);
    if (memberRef) {
      return conflict(res, 'Cannot delete team: referenced by team members');
    }

    store.teams = store.teams.filter((item) => item.id !== teamId);
    persistStore();
    return sendJson(res, 200, { id: teamId, deleted: true });
  }

  if (req.method === 'POST' && appPath === '/api/envmesh/team-members') {
    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const required = ['name', 'role', 'teamId'];
    for (const field of required) {
      if (!String(body[field] || '').trim()) {
        return badRequest(res, `Missing field: ${field}`);
      }
    }

    if (!store.teams.some((team) => team.id === body.teamId)) {
      return badRequest(res, 'Invalid teamId');
    }

    const member = {
      id: generateId('member'),
      name: String(body.name).trim(),
      role: String(body.role).trim(),
      email: String(body.email || '').trim(),
      teamId: String(body.teamId)
    };

    store.teamMembers.push(member);
    persistStore();
    return sendJson(res, 201, member);
  }

  if (req.method === 'PATCH' && /^\/api\/envmesh\/team-members\/[^/]+$/.test(appPath)) {
    const memberId = appPath.split('/').pop();
    const member = store.teamMembers.find((item) => item.id === memberId);
    if (!member) {
      return notFound(res);
    }

    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    if (body.name !== undefined) {
      const next = String(body.name).trim();
      if (!next) {
        return badRequest(res, 'name cannot be empty');
      }
      member.name = next;
    }

    if (body.role !== undefined) {
      const next = String(body.role).trim();
      if (!next) {
        return badRequest(res, 'role cannot be empty');
      }
      member.role = next;
    }

    if (body.email !== undefined) {
      member.email = String(body.email).trim();
    }

    if (body.teamId !== undefined) {
      const next = String(body.teamId);
      if (!store.teams.some((team) => team.id === next)) {
        return badRequest(res, 'Invalid teamId');
      }
      member.teamId = next;
    }

    persistStore();
    return sendJson(res, 200, member);
  }

  if (req.method === 'DELETE' && /^\/api\/envmesh\/team-members\/[^/]+$/.test(appPath)) {
    const memberId = appPath.split('/').pop();
    const before = store.teamMembers.length;
    store.teamMembers = store.teamMembers.filter((item) => item.id !== memberId);
    if (store.teamMembers.length === before) {
      return notFound(res);
    }
    persistStore();
    return sendJson(res, 200, { id: memberId, deleted: true });
  }

  if (req.method === 'POST' && appPath === '/api/envmesh/test-activities') {
    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const name = String(body.name || '').trim();
    if (!name) {
      return badRequest(res, 'Missing field: name');
    }

    const duplicate = store.testActivities.some(
      (item) => String(item.name || '').trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      return badRequest(res, 'Test activity name already exists');
    }

    const activity = {
      id: generateId('activity'),
      name,
      description: String(body.description || '').trim()
    };

    store.testActivities.push(activity);
    persistStore();
    return sendJson(res, 201, activity);
  }

  if (req.method === 'PATCH' && /^\/api\/envmesh\/test-activities\/[^/]+$/.test(appPath)) {
    const activityId = appPath.split('/').pop();
    const activity = store.testActivities.find((item) => item.id === activityId);
    if (!activity) {
      return notFound(res);
    }

    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    if (body.name !== undefined) {
      const nextName = String(body.name).trim();
      if (!nextName) {
        return badRequest(res, 'name cannot be empty');
      }
      const duplicate = store.testActivities.some(
        (item) => item.id !== activityId && String(item.name || '').trim().toLowerCase() === nextName.toLowerCase()
      );
      if (duplicate) {
        return badRequest(res, 'Test activity name already exists');
      }
      activity.name = nextName;
    }

    if (body.description !== undefined) {
      activity.description = String(body.description).trim();
    }

    persistStore();
    return sendJson(res, 200, activity);
  }

  if (req.method === 'DELETE' && /^\/api\/envmesh\/test-activities\/[^/]+$/.test(appPath)) {
    const activityId = appPath.split('/').pop();
    const activity = store.testActivities.find((item) => item.id === activityId);
    if (!activity) {
      return notFound(res);
    }

    // Booking.testType currently stores activity name, so delete checks are name-based.
    const bookingRef = store.bookings.some(
      (booking) => String(booking.testType || '').trim().toLowerCase() === String(activity.name || '').trim().toLowerCase()
    );
    if (bookingRef) {
      return conflict(res, 'Cannot delete test activity: referenced by bookings');
    }

    const envRef = store.environments.some(
      (env) => Array.isArray(env.testActivityIds) && env.testActivityIds.includes(activityId)
    );
    if (envRef) {
      return conflict(res, 'Cannot delete test activity: referenced by environments');
    }

    store.testActivities = store.testActivities.filter((item) => item.id !== activityId);
    persistStore();
    return sendJson(res, 200, { id: activityId, deleted: true });
  }

  if (req.method === 'POST' && appPath === '/api/envmesh/applications') {
    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const name = String(body.name || '').trim();
    if (!name) {
      return badRequest(res, 'Missing field: name');
    }

    const duplicate = store.applications.some(
      (item) => String(item.name || '').trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      return badRequest(res, 'Application name already exists');
    }

    const application = { id: generateId('app'), name };
    store.applications.push(application);
    persistStore();
    return sendJson(res, 201, application);
  }

  if (req.method === 'PATCH' && /^\/api\/envmesh\/applications\/[^/]+$/.test(appPath)) {
    const appId = appPath.split('/').pop();
    const application = store.applications.find((item) => item.id === appId);
    if (!application) {
      return notFound(res);
    }

    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    if (body.name !== undefined) {
      const nextName = String(body.name).trim();
      if (!nextName) {
        return badRequest(res, 'name cannot be empty');
      }
      const duplicate = store.applications.some(
        (item) => item.id !== appId && String(item.name || '').trim().toLowerCase() === nextName.toLowerCase()
      );
      if (duplicate) {
        return badRequest(res, 'Application name already exists');
      }
      application.name = nextName;
    }

    persistStore();
    return sendJson(res, 200, application);
  }

  if (req.method === 'DELETE' && /^\/api\/envmesh\/applications\/[^/]+$/.test(appPath)) {
    const appId = appPath.split('/').pop();
    const application = store.applications.find((item) => item.id === appId);
    if (!application) {
      return notFound(res);
    }

    const envRef = store.environments.some((env) => Array.isArray(env.applicationIds) && env.applicationIds.includes(appId));
    if (envRef) {
      return conflict(res, 'Cannot delete application: referenced by environments');
    }

    store.applications = store.applications.filter((item) => item.id !== appId);
    persistStore();
    return sendJson(res, 200, { id: appId, deleted: true });
  }

  if (req.method === 'POST' && appPath === '/api/envmesh/pi-calendars') {
    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const startDate = String(body.startDate || '').trim();
    if (!startDate) {
      return badRequest(res, 'Missing field: startDate');
    }

    const plan = buildPiPlan(startDate, generateId);
    if (!plan) {
      return badRequest(res, 'startDate must be YYYY-MM-DD');
    }

    const calendar = {
      id: generateId('pi'),
      name: String(body.name || '').trim() || `PI ${startDate}`,
      ...plan
    };

    store.piCalendars.push(calendar);
    persistStore();
    return sendJson(res, 201, calendar);
  }

  if (req.method === 'PATCH' && /^\/api\/envmesh\/pi-calendars\/[^/]+$/.test(appPath)) {
    const piId = appPath.split('/').pop();
    const calendar = store.piCalendars.find((item) => item.id === piId);
    if (!calendar) {
      return notFound(res);
    }

    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    if (body.name !== undefined) {
      const nextName = String(body.name).trim();
      if (!nextName) {
        return badRequest(res, 'name cannot be empty');
      }
      calendar.name = nextName;
    }

    if (body.startDate !== undefined) {
      const startDate = String(body.startDate).trim();
      const plan = buildPiPlan(startDate, generateId);
      if (!plan) {
        return badRequest(res, 'startDate must be YYYY-MM-DD');
      }
      calendar.startDate = plan.startDate;
      calendar.phases = plan.phases;
      calendar.gapStartDate = plan.gapStartDate;
      calendar.gapEndDate = plan.gapEndDate;
    }

    if (body.phases !== undefined) {
      const phaseError = validatePiPhases(body.phases);
      if (phaseError) {
        return badRequest(res, phaseError);
      }
      calendar.phases = body.phases.map((phase) => ({
        id: phase.id || generateId('phase'),
        name: String(phase.name).trim(),
        startDate: String(phase.startDate),
        endDate: String(phase.endDate)
      }));
    }

    if (body.gapStartDate !== undefined) {
      const next = String(body.gapStartDate).trim();
      if (!isDateOnly(next)) {
        return badRequest(res, 'gapStartDate must be YYYY-MM-DD');
      }
      calendar.gapStartDate = next;
    }

    if (body.gapEndDate !== undefined) {
      const next = String(body.gapEndDate).trim();
      if (!isDateOnly(next)) {
        return badRequest(res, 'gapEndDate must be YYYY-MM-DD');
      }
      calendar.gapEndDate = next;
    }

    persistStore();
    return sendJson(res, 200, calendar);
  }

  if (req.method === 'DELETE' && /^\/api\/envmesh\/pi-calendars\/[^/]+\/phases\/[^/]+$/.test(appPath)) {
    const parts = appPath.split('/');
    const piId = parts[4];
    const phaseId = parts[6];

    const calendar = store.piCalendars.find((item) => item.id === piId);
    if (!calendar) {
      return notFound(res);
    }

    // Phase deletion is intentionally local to the PI record; no cross-entity references yet.
    const before = (calendar.phases || []).length;
    calendar.phases = (calendar.phases || []).filter((phase) => phase.id !== phaseId);
    if (calendar.phases.length === before) {
      return notFound(res);
    }

    persistStore();
    return sendJson(res, 200, { id: phaseId, deleted: true });
  }

  if (req.method === 'DELETE' && /^\/api\/envmesh\/pi-calendars\/[^/]+$/.test(appPath)) {
    const piId = appPath.split('/').pop();
    const before = store.piCalendars.length;
    store.piCalendars = store.piCalendars.filter((item) => item.id !== piId);
    if (store.piCalendars.length === before) {
      return notFound(res);
    }

    persistStore();
    return sendJson(res, 200, { id: piId, deleted: true });
  }

  if (req.method === 'POST' && appPath === '/api/envmesh/environments') {
    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const required = ['name', 'location', 'platform', 'accountTier', 'teamId'];
    for (const field of required) {
      if (!body[field]) {
        return badRequest(res, `Missing field: ${field}`);
      }
    }

    if (!store.teams.some((team) => team.id === body.teamId)) {
      return badRequest(res, 'Invalid teamId');
    }

    const applicationIds = Array.isArray(body.applicationIds) ? body.applicationIds.map((id) => String(id)) : [];
    const invalidApplication = applicationIds.find((appId) => !store.applications.some((app) => app.id === appId));
    if (invalidApplication) {
      return badRequest(res, `Invalid applicationId: ${invalidApplication}`);
    }

    const testActivityIds = Array.isArray(body.testActivityIds) ? body.testActivityIds.map((id) => String(id)) : [];
    const invalidActivity = testActivityIds.find((activityId) => !store.testActivities.some((activity) => activity.id === activityId));
    if (invalidActivity) {
      return badRequest(res, `Invalid testActivityId: ${invalidActivity}`);
    }

    const env = {
      id: generateId('env'),
      name: String(body.name),
      location: String(body.location),
      platform: String(body.platform),
      accountTier: String(body.accountTier),
      teamId: String(body.teamId),
      hosting: body.hosting === 'on-prem' || body.hosting === 'cloud' ? body.hosting : inferHosting(body.platform, body.location),
      applicationIds,
      testActivityIds,
      x: Number.isFinite(body.x) ? body.x : 120,
      y: Number.isFinite(body.y) ? body.y : 120
    };

    store.environments.push(normalizeEnvironmentRecord(env));
    persistStore();
    return sendJson(res, 201, env);
  }

  if (req.method === 'PATCH' && /^\/api\/envmesh\/environments\/[^/]+$/.test(appPath)) {
    const environmentId = appPath.split('/').pop();
    const env = store.environments.find((item) => item.id === environmentId);
    if (!env) {
      return notFound(res);
    }

    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    if (body.x !== undefined) {
      if (!Number.isFinite(body.x)) {
        return badRequest(res, 'x must be a number');
      }
      env.x = body.x;
    }

    if (body.y !== undefined) {
      if (!Number.isFinite(body.y)) {
        return badRequest(res, 'y must be a number');
      }
      env.y = body.y;
    }

    if (body.name !== undefined) {
      const next = String(body.name).trim();
      if (!next) {
        return badRequest(res, 'name cannot be empty');
      }
      env.name = next;
    }

    if (body.location !== undefined) {
      const next = String(body.location).trim();
      if (!next) {
        return badRequest(res, 'location cannot be empty');
      }
      env.location = next;
    }

    if (body.platform !== undefined) {
      const next = String(body.platform).trim();
      if (!next) {
        return badRequest(res, 'platform cannot be empty');
      }
      env.platform = next;
    }

    if (body.accountTier !== undefined) {
      const next = String(body.accountTier).trim();
      if (!next) {
        return badRequest(res, 'accountTier cannot be empty');
      }
      env.accountTier = next;
    }

    if (body.teamId !== undefined) {
      const next = String(body.teamId);
      if (!store.teams.some((team) => team.id === next)) {
        return badRequest(res, 'Invalid teamId');
      }
      env.teamId = next;
    }

    if (body.hosting !== undefined) {
      const next = String(body.hosting).trim().toLowerCase();
      if (next !== 'cloud' && next !== 'on-prem') {
        return badRequest(res, 'hosting must be "cloud" or "on-prem"');
      }
      env.hosting = next;
    }

    if (body.applicationIds !== undefined) {
      if (!Array.isArray(body.applicationIds)) {
        return badRequest(res, 'applicationIds must be an array');
      }
      const nextIds = body.applicationIds.map((id) => String(id));
      const invalid = nextIds.find((appId) => !store.applications.some((app) => app.id === appId));
      if (invalid) {
        return badRequest(res, `Invalid applicationId: ${invalid}`);
      }
      env.applicationIds = Array.from(new Set(nextIds));
    }

    if (body.testActivityIds !== undefined) {
      if (!Array.isArray(body.testActivityIds)) {
        return badRequest(res, 'testActivityIds must be an array');
      }
      const nextIds = body.testActivityIds.map((id) => String(id));
      const invalid = nextIds.find((activityId) => !store.testActivities.some((activity) => activity.id === activityId));
      if (invalid) {
        return badRequest(res, `Invalid testActivityId: ${invalid}`);
      }
      env.testActivityIds = Array.from(new Set(nextIds));
    }

    Object.assign(env, normalizeEnvironmentRecord(env));
    persistStore();
    return sendJson(res, 200, env);
  }

  if (req.method === 'POST' && appPath === '/api/envmesh/links') {
    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const fromEnvironmentId = String(body.fromEnvironmentId || '');
    const toEnvironmentId = String(body.toEnvironmentId || '');
    const label = String(body.label || '').trim();

    if (!fromEnvironmentId || !toEnvironmentId || !label) {
      return badRequest(res, 'fromEnvironmentId, toEnvironmentId and label are required');
    }

    if (fromEnvironmentId === toEnvironmentId) {
      return badRequest(res, 'Self-link is not allowed');
    }

    const envMap = getEnvironmentMap();
    if (!envMap.has(fromEnvironmentId) || !envMap.has(toEnvironmentId)) {
      return badRequest(res, 'Both environments must exist');
    }

    const duplicate = store.links.some(
      (link) => link.fromEnvironmentId === fromEnvironmentId && link.toEnvironmentId === toEnvironmentId && link.label === label
    );

    if (duplicate) {
      return badRequest(res, 'Duplicate link is not allowed');
    }

    const link = { id: generateId('link'), fromEnvironmentId, toEnvironmentId, label };
    store.links.push(link);
    persistStore();
    return sendJson(res, 201, link);
  }

  if (req.method === 'PATCH' && /^\/api\/envmesh\/links\/[^/]+$/.test(appPath)) {
    const linkId = appPath.split('/').pop();
    const link = store.links.find((item) => item.id === linkId);
    if (!link) {
      return notFound(res);
    }

    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const nextFrom = body.fromEnvironmentId !== undefined ? String(body.fromEnvironmentId) : link.fromEnvironmentId;
    const nextTo = body.toEnvironmentId !== undefined ? String(body.toEnvironmentId) : link.toEnvironmentId;
    const nextLabel = body.label !== undefined ? String(body.label).trim() : link.label;

    if (!nextFrom || !nextTo || !nextLabel) {
      return badRequest(res, 'fromEnvironmentId, toEnvironmentId and label are required');
    }
    if (nextFrom === nextTo) {
      return badRequest(res, 'Self-link is not allowed');
    }
    const envMap = getEnvironmentMap();
    if (!envMap.has(nextFrom) || !envMap.has(nextTo)) {
      return badRequest(res, 'Both environments must exist');
    }

    const duplicate = store.links.some(
      (item) =>
        item.id !== linkId &&
        item.fromEnvironmentId === nextFrom &&
        item.toEnvironmentId === nextTo &&
        item.label === nextLabel
    );
    if (duplicate) {
      return badRequest(res, 'Duplicate link is not allowed');
    }

    link.fromEnvironmentId = nextFrom;
    link.toEnvironmentId = nextTo;
    link.label = nextLabel;
    persistStore();
    return sendJson(res, 200, link);
  }

  if (req.method === 'DELETE' && /^\/api\/envmesh\/links\/[^/]+$/.test(appPath)) {
    const linkId = appPath.split('/').pop();
    const before = store.links.length;
    store.links = store.links.filter((link) => link.id !== linkId);

    if (store.links.length === before) {
      return notFound(res);
    }

    persistStore();
    return sendJson(res, 200, { id: linkId, deleted: true });
  }

  if (req.method === 'POST' && appPath === '/api/envmesh/bookings') {
    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    const required = ['environmentId', 'teamId', 'testType', 'title', 'start', 'end'];
    for (const field of required) {
      if (!body[field]) {
        return badRequest(res, `Missing field: ${field}`);
      }
    }

    const startIso = toIso(body.start);
    const endIso = toIso(body.end);
    if (!startIso || !endIso) {
      return badRequest(res, 'start and end must be valid ISO timestamps');
    }

    if (new Date(startIso) >= new Date(endIso)) {
      return badRequest(res, 'start must be before end');
    }

    if (!store.environments.some((env) => env.id === body.environmentId)) {
      return badRequest(res, 'Invalid environmentId');
    }

    if (!store.teams.some((team) => team.id === body.teamId)) {
      return badRequest(res, 'Invalid teamId');
    }

    const booking = {
      id: generateId('book'),
      environmentId: String(body.environmentId),
      teamId: String(body.teamId),
      testType: String(body.testType),
      title: String(body.title),
      start: startIso,
      end: endIso,
      status: String(body.status || 'planned')
    };

    if (overlapsExistingBooking(booking)) {
      return sendJson(res, 409, { error: 'Overlapping booking exists for this environment' });
    }

    store.bookings.push(booking);
    persistStore();
    return sendJson(res, 201, booking);
  }

  if (req.method === 'PATCH' && /^\/api\/envmesh\/bookings\/[^/]+$/.test(appPath)) {
    const bookingId = appPath.split('/').pop();
    const booking = store.bookings.find((item) => item.id === bookingId);
    if (!booking) {
      return notFound(res);
    }

    const body = await parseBody(req).catch((error) => ({ __error: error.message }));
    if (body.__error) {
      return badRequest(res, body.__error);
    }

    if (body.status !== undefined) {
      const status = String(body.status);
      const allowed = ['planned', 'active', 'done', 'canceled'];
      if (!allowed.includes(status)) {
        return badRequest(res, `status must be one of: ${allowed.join(', ')}`);
      }
      booking.status = status;
    }

    persistStore();
    return sendJson(res, 200, booking);
  }

  return notFound(res);
}
