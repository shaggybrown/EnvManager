const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPiPlan, validatePiPhases, isDateOnly } = require('../../lib/piCalendar');

test('AC-ENV-019-UNIT-01: buildPiPlan generates sprint phases and PI gap from start date', () => {
  let i = 0;
  const plan = buildPiPlan('2026-01-05', () => `phase-test-${++i}`);

  assert.ok(plan);
  assert.equal(plan.startDate, '2026-01-05');
  assert.equal(plan.phases.length, 6);
  assert.equal(plan.phases[0].name, 'Sprint 0');
  assert.equal(plan.phases[0].startDate, '2026-01-05');
  assert.equal(plan.phases[0].endDate, '2026-01-16');
  assert.equal(plan.phases[2].startDate, '2026-02-02');
  assert.equal(plan.phases[2].endDate, '2026-02-13');
  assert.equal(plan.phases[5].name, 'Hardening Sprint');
  assert.equal(plan.gapStartDate, '2026-03-30');
  assert.equal(plan.gapEndDate, '2026-04-03');
});

test('AC-ENV-019-UNIT-02: buildPiPlan rejects invalid startDate format', () => {
  assert.equal(buildPiPlan('01-05-2026'), null);
  assert.equal(buildPiPlan('2026/01/05'), null);
});

test('AC-ENV-019-UNIT-03: validatePiPhases catches invalid phase ranges', () => {
  const error = validatePiPhases([
    { name: 'Sprint X', startDate: '2026-01-10', endDate: '2026-01-01' }
  ]);
  assert.equal(error, 'Each phase startDate must be on or before endDate');
});

test('AC-ENV-019-UNIT-04: isDateOnly validates YYYY-MM-DD format', () => {
  assert.equal(isDateOnly('2026-02-19'), true);
  assert.equal(isDateOnly('2026-2-19'), false);
});
