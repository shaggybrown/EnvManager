const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer } = require('../helpers/serverHarness');

let server;

test.before(async () => {
  server = await startServer({ port: 8791 });
});

test.after(async () => {
  await server.stop();
});

async function api(path, options = {}) {
  const response = await fetch(`http://127.0.0.1:${server.port}${path}`, {
    headers: { 'content-type': 'application/json' },
    ...options
  });
  const body = await response.json().catch(() => ({}));
  return { response, body };
}

test('AC-ENV-009-API-01: health endpoint returns ok', async () => {
  const { response, body } = await api('/api/health');
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.project, 'EnvManager');
});

test('AC-ENV-016-API-01: envmesh returns settings entities and environment snapshot', async () => {
  const { response, body } = await api('/api/envmesh?at=2026-02-18T15:00:00.000Z');
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(body.teams));
  assert.ok(Array.isArray(body.teamMembers));
  assert.ok(Array.isArray(body.testActivities));
  assert.ok(Array.isArray(body.applications));
  assert.ok(Array.isArray(body.piCalendars));
  assert.ok(Array.isArray(body.environments));
});

test('AC-ENV-007-API-01 & AC-ENV-008-API-01: derived status/usage is computed in snapshot', async () => {
  const { body } = await api('/api/envmesh?at=2026-02-18T15:00:00.000Z');
  const env = body.environments.find((item) => item.id === 'env-aws-dev');
  assert.ok(env);
  assert.equal(typeof env.status, 'string');
  assert.equal(typeof env.usage, 'number');
});

test('AC-ENV-015-API-01: team create/update succeeds', async () => {
  const created = await api('/api/envmesh/teams', {
    method: 'POST',
    body: JSON.stringify({ name: 'Team Cypress' })
  });
  assert.equal(created.response.status, 201);

  const patched = await api(`/api/envmesh/teams/${encodeURIComponent(created.body.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ name: 'Team Cypress Updated' })
  });
  assert.equal(patched.response.status, 200);
  assert.equal(patched.body.name, 'Team Cypress Updated');
});

test('AC-ENV-020-API-01: team delete blocked when referenced by environments', async () => {
  const { response, body } = await api('/api/envmesh/teams/team-qa', {
    method: 'DELETE'
  });
  assert.equal(response.status, 409);
  assert.match(body.error, /referenced by environments/);
});

test('AC-ENV-017-API-01: team member create/update/delete works', async () => {
  const created = await api('/api/envmesh/team-members', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Test Member',
      role: 'QA',
      email: 'test.member@example.com',
      teamId: 'team-qa'
    })
  });
  assert.equal(created.response.status, 201);

  const patched = await api(`/api/envmesh/team-members/${encodeURIComponent(created.body.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ role: 'Senior QA' })
  });
  assert.equal(patched.response.status, 200);
  assert.equal(patched.body.role, 'Senior QA');

  const deleted = await api(`/api/envmesh/team-members/${encodeURIComponent(created.body.id)}`, {
    method: 'DELETE'
  });
  assert.equal(deleted.response.status, 200);
});

test('AC-ENV-018-API-01: test activity create/update/delete and booking reference guard works', async () => {
  const create = await api('/api/envmesh/test-activities', {
    method: 'POST',
    body: JSON.stringify({ name: 'Chaos', description: 'Chaos testing' })
  });
  assert.equal(create.response.status, 201);

  const patch = await api(`/api/envmesh/test-activities/${encodeURIComponent(create.body.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ description: 'Chaos suite' })
  });
  assert.equal(patch.response.status, 200);

  const deleteOk = await api(`/api/envmesh/test-activities/${encodeURIComponent(create.body.id)}`, {
    method: 'DELETE'
  });
  assert.equal(deleteOk.response.status, 200);

  const deleteBlocked = await api('/api/envmesh/test-activities/activity-3', {
    method: 'DELETE'
  });
  assert.equal(deleteBlocked.response.status, 409);
});

test('AC-ENV-009-API-02 & AC-ENV-014-API-01: environment create and patch details/position', async () => {
  const create = await api('/api/envmesh/environments', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Env Test',
      location: 'lab',
      platform: 'On-Prem',
      accountTier: 'Shared',
      teamId: 'team-qa'
    })
  });
  assert.equal(create.response.status, 201);

  const patch = await api(`/api/envmesh/environments/${encodeURIComponent(create.body.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      x: 333,
      y: 111,
      name: 'Env Test Updated',
      platform: 'Cloud'
    })
  });
  assert.equal(patch.response.status, 200);
  assert.equal(patch.body.x, 333);
  assert.equal(patch.body.name, 'Env Test Updated');
});

test('AC-ENV-002-API-01 & AC-ENV-026-API-01: link create/patch/delete with duplicate prevention', async () => {
  const create = await api('/api/envmesh/links', {
    method: 'POST',
    body: JSON.stringify({
      fromEnvironmentId: 'env-aws-dev',
      toEnvironmentId: 'env-dc-lab',
      label: 'Queue'
    })
  });
  assert.equal(create.response.status, 201);

  const duplicate = await api('/api/envmesh/links', {
    method: 'POST',
    body: JSON.stringify({
      fromEnvironmentId: 'env-aws-dev',
      toEnvironmentId: 'env-dc-lab',
      label: 'Queue'
    })
  });
  assert.equal(duplicate.response.status, 400);

  const patch = await api(`/api/envmesh/links/${encodeURIComponent(create.body.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      fromEnvironmentId: 'env-aks-stage',
      toEnvironmentId: 'env-dc-lab',
      label: 'Queue Updated'
    })
  });
  assert.equal(patch.response.status, 200);
  assert.equal(patch.body.label, 'Queue Updated');

  const del = await api(`/api/envmesh/links/${encodeURIComponent(create.body.id)}`, { method: 'DELETE' });
  assert.equal(del.response.status, 200);
});

test('AC-ENV-027-API-01: application CRUD and referential integrity checks', async () => {
  const create = await api('/api/envmesh/applications', {
    method: 'POST',
    body: JSON.stringify({ name: 'Billing Portal' })
  });
  assert.equal(create.response.status, 201);

  const patch = await api(`/api/envmesh/applications/${encodeURIComponent(create.body.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ name: 'Billing Portal v2' })
  });
  assert.equal(patch.response.status, 200);
  assert.equal(patch.body.name, 'Billing Portal v2');

  const envPatch = await api('/api/envmesh/environments/env-aws-dev', {
    method: 'PATCH',
    body: JSON.stringify({ applicationIds: [create.body.id], testActivityIds: ['activity-mltn3v5q-izljj7'] })
  });
  assert.equal(envPatch.response.status, 200);
  assert.deepEqual(envPatch.body.applicationIds, [create.body.id]);

  const deleteBlocked = await api(`/api/envmesh/applications/${encodeURIComponent(create.body.id)}`, {
    method: 'DELETE'
  });
  assert.equal(deleteBlocked.response.status, 409);

  const envClear = await api('/api/envmesh/environments/env-aws-dev', {
    method: 'PATCH',
    body: JSON.stringify({ applicationIds: [] })
  });
  assert.equal(envClear.response.status, 200);

  const deleteOk = await api(`/api/envmesh/applications/${encodeURIComponent(create.body.id)}`, {
    method: 'DELETE'
  });
  assert.equal(deleteOk.response.status, 200);
});

test('AC-ENV-005-API-01 & AC-ENV-006-API-01: booking overlap is rejected and nearby bookings are returned', async () => {
  const overlap = await api('/api/envmesh/bookings', {
    method: 'POST',
    body: JSON.stringify({
      environmentId: 'env-aws-dev',
      teamId: 'team-qa',
      testType: 'Regression',
      title: 'Overlap attempt',
      start: '2026-02-18T16:00:00.000Z',
      end: '2026-02-18T17:00:00.000Z'
    })
  });
  assert.equal(overlap.response.status, 409);

  const snapshot = await api('/api/envmesh?at=2026-02-18T15:00:00.000Z');
  assert.equal(snapshot.response.status, 200);
  assert.ok(snapshot.body.bookingsNear.length > 0);
});

test('AC-ENV-019-API-01: PI create, phase delete, and PI delete work', async () => {
  const create = await api('/api/envmesh/pi-calendars', {
    method: 'POST',
    body: JSON.stringify({ name: 'PI Test', startDate: '2026-05-04' })
  });
  assert.equal(create.response.status, 201);
  assert.equal(create.body.phases.length, 6);
  assert.equal(create.body.phases[0].startDate, '2026-05-04');
  assert.equal(create.body.phases[0].endDate, '2026-05-15');
  assert.equal(create.body.phases[1].startDate, '2026-05-18');
  assert.equal(create.body.gapStartDate, '2026-07-27');
  assert.equal(create.body.gapEndDate, '2026-07-31');

  const phaseId = create.body.phases[0].id;
  const phaseDelete = await api(
    `/api/envmesh/pi-calendars/${encodeURIComponent(create.body.id)}/phases/${encodeURIComponent(phaseId)}`,
    { method: 'DELETE' }
  );
  assert.equal(phaseDelete.response.status, 200);

  const piDelete = await api(`/api/envmesh/pi-calendars/${encodeURIComponent(create.body.id)}`, {
    method: 'DELETE'
  });
  assert.equal(piDelete.response.status, 200);
});

test('AC-ENV-010-API-01: base path mode serves API under configured prefix', async () => {
  const baseServer = await startServer({ port: 8792, basePath: '/mp' });
  const response = await fetch(`http://127.0.0.1:${baseServer.port}/mp/api/health`);
  assert.equal(response.status, 200);
  await baseServer.stop();
});
