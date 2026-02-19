const test = require('node:test');
const assert = require('node:assert/strict');
const { filterEnvironments } = require('../../lib/envFilters');

test('AC-ENV-028-UNIT-01: filters by application, test activity, and hosting are conjunctive', () => {
  const environments = [
    { id: 'env-1', hosting: 'cloud', applicationIds: ['app-1'], testActivityIds: ['act-1'] },
    { id: 'env-2', hosting: 'cloud', applicationIds: ['app-2'], testActivityIds: ['act-1'] },
    { id: 'env-3', hosting: 'on-prem', applicationIds: ['app-1'], testActivityIds: ['act-2'] }
  ];

  const filtered = filterEnvironments(environments, {
    applicationId: 'app-1',
    testActivityId: 'act-1',
    hosting: 'cloud'
  });

  assert.deepEqual(
    filtered.map((env) => env.id),
    ['env-1']
  );
});
