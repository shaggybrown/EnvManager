const { test, expect } = require('@playwright/test');

function localDateTimeInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}`;
}

async function acceptNextDialog(page) {
  page.once('dialog', (dialog) => dialog.accept());
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('AC-ENV-001-UI-01 & AC-ENV-002-UI-01: operations topology renders environment cards and link labels', async ({ page }) => {
  await expect(page.locator('.env-card')).toHaveCount(3);
  await expect(page.locator('.env-card').first().locator('.name')).toBeVisible();
  await expect(page.locator('#linkLayer text', { hasText: 'API' })).toBeVisible();
  await expect(page.locator('#linkLayer text', { hasText: 'DB' })).toBeVisible();
});

test('AC-ENV-004-UI-01: snapshot controls update offset state and refresh action is available', async ({ page }) => {
  await page.locator('#dayOffset').fill('3');
  await expect(page.locator('#offsetLabel')).toHaveText('3d');
  await page.locator('#refreshBtn').click();
  await expect(page.locator('#bookingList')).toBeVisible();
});

test('AC-ENV-024-UI-01: selecting a sprint sets snapshot datetime from PI sprint start', async ({ page }) => {
  const sprintSelect = page.locator('#snapshotSprint');
  const optionCount = await sprintSelect.locator('option').count();
  expect(optionCount).toBeGreaterThan(1);

  const sprintValue = await sprintSelect.locator('option').nth(1).getAttribute('value');
  await sprintSelect.selectOption(sprintValue || '');
  await expect(page.locator('#snapshotDate')).toHaveValue(/2026-02-02T/);
  await expect(page.locator('#offsetLabel')).toHaveText('0d');
});

test('AC-ENV-025-UI-01 & AC-ENV-025-UI-02: help screen is accessible and key controls expose hover tips', async ({
  page
}) => {
  await page.getByRole('button', { name: 'Help' }).click();
  await expect(page.locator('#screen-help')).toBeVisible();
  await expect(page.locator('#screen-help')).toContainText('Snapshot Intent');
  await expect(page.locator('#screen-help')).toContainText('environment cards');

  await page.getByRole('button', { name: 'Operations' }).click();
  await expect(page.locator('#snapshotSprint')).toHaveAttribute('title', /jump the snapshot date/i);
  await expect(page.locator('#snapshotDate')).toHaveAttribute('title', /base date and time/i);
  await expect(page.locator('#dayOffset')).toHaveAttribute('title', /Shift snapshot date/i);
  await expect(page.locator('#refreshBtn')).toHaveAttribute('title', /Recompute the snapshot/i);
});

test('AC-ENV-003-UI-01: adding a link updates topology label rendering', async ({ page }) => {
  const label = `Queue-${Date.now().toString().slice(-4)}`;
  const linkForm = page.locator('#linkForm');
  await linkForm.locator('#fromEnvSelect').selectOption('env-aws-dev');
  await linkForm.locator('#toEnvSelect').selectOption('env-dc-lab');
  await linkForm.locator('input[name="label"]').fill(label);
  await linkForm.getByRole('button', { name: 'Create Link' }).click();

  await expect(page.locator('#linkLayer text', { hasText: label })).toBeVisible();
});

test('AC-ENV-026-UI-01: links can be edited and removed from link manager list', async ({ page }) => {
  const label = `EditLink-${Date.now().toString().slice(-4)}`;
  const updatedLabel = `${label}-U`;
  const linkForm = page.locator('#linkForm');
  await linkForm.locator('#fromEnvSelect').selectOption('env-aws-dev');
  await linkForm.locator('#toEnvSelect').selectOption('env-dc-lab');
  await linkForm.locator('input[name="label"]').fill(label);
  await linkForm.getByRole('button', { name: 'Create Link' }).click();

  const row = page.locator('#linkList .entity-item').last();
  await expect(row.locator('input')).toHaveValue(label);
  await row.locator('input').fill(updatedLabel);
  await row.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('#linkLayer text', { hasText: updatedLabel })).toBeVisible();

  await acceptNextDialog(page);
  await row.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('#linkLayer text', { hasText: updatedLabel })).toHaveCount(0);
});

test('AC-ENV-014-UI-01 & AC-ENV-014-UI-02: environment lock controls editability and relocks after save', async ({ page }) => {
  const firstCard = page.locator('.env-card').first();
  await firstCard.click();

  const updateBtn = page.locator('#updateEnvBtn');
  await expect(updateBtn).toBeDisabled();

  await firstCard.locator('.lock-btn').click();
  await expect(updateBtn).toBeEnabled();

  const newName = `Env UI ${Date.now().toString().slice(-4)}`;
  await page.locator('#detailName').fill(newName);
  await updateBtn.click();

  await expect(updateBtn).toBeDisabled();
  await expect(page.locator('.env-card').first().locator('.name')).toContainText(newName);
});

test('AC-ENV-006-UI-01: booking creation appears in bookings-near list and status can be patched', async ({ page }) => {
  const title = `UI Booking ${Date.now().toString().slice(-5)}`;
  const now = new Date();
  const start = new Date(now.getTime() + 30 * 60 * 1000);
  const end = new Date(now.getTime() + 90 * 60 * 1000);

  const bookingForm = page.locator('#bookingForm');
  await bookingForm.locator('#bookingEnvSelect').selectOption('env-aks-stage');
  await bookingForm.locator('#bookingTeamSelect').selectOption('team-int');
  await bookingForm.locator('input[name="testType"]').fill('Smoke');
  await bookingForm.locator('input[name="title"]').fill(title);
  await bookingForm.locator('input[name="start"]').fill(localDateTimeInputValue(start));
  await bookingForm.locator('input[name="end"]').fill(localDateTimeInputValue(end));
  await bookingForm.getByRole('button', { name: 'Create Booking' }).click();

  const bookingItem = page.locator('#bookingList .booking-item', { hasText: title });
  await expect(bookingItem).toBeVisible();

  await bookingItem.locator('select').selectOption('active');
  await expect(page.locator('#toast')).toContainText('Booking status updated');
});

test('AC-ENV-016-UI-01 & AC-ENV-015-UI-01: settings navigation and scrum team add/edit/delete', async ({ page }) => {
  await page.getByRole('button', { name: 'Scrum Teams' }).click();
  await expect(page.locator('#screen-settings-teams')).toBeVisible();

  const items = page.locator('#teamList .entity-item');
  const beforeCount = await items.count();
  const teamName = `Team UI ${Date.now().toString().slice(-4)}`;
  await page.locator('#teamNameInput').fill(teamName);
  await page.getByRole('button', { name: 'Add Team' }).click();

  await expect(items).toHaveCount(beforeCount + 1);
  let teamItem = items.last();
  await expect(teamItem.locator('input').first()).toHaveValue(teamName);

  const renamed = `${teamName} X`;
  await teamItem.locator('input').fill(renamed);
  await teamItem.getByRole('button', { name: 'Save' }).click();

  teamItem = items.last();
  await expect(teamItem.locator('input').first()).toHaveValue(renamed);

  await acceptNextDialog(page);
  await teamItem.getByRole('button', { name: 'Delete' }).click();
  await expect(items).toHaveCount(beforeCount);
});

test('AC-ENV-017-UI-02: team members screen supports add/edit/delete flow', async ({ page }) => {
  await page.getByRole('button', { name: 'Team Members' }).click();
  await expect(page.locator('#screen-settings-members')).toBeVisible();

  const items = page.locator('#memberList .entity-item');
  const beforeCount = await items.count();
  const memberName = `Member UI ${Date.now().toString().slice(-4)}`;
  await page.locator('#memberNameInput').fill(memberName);
  await page.locator('#memberEmailInput').fill('member.ui@example.com');
  await page.locator('#memberRoleInput').fill('QA Engineer');
  await page.locator('#memberTeamSelect').selectOption('team-qa');
  await page.getByRole('button', { name: 'Add Member' }).click();

  await expect(items).toHaveCount(beforeCount + 1);
  let memberItem = items.last();
  await expect(memberItem.locator('input').first()).toHaveValue(memberName);

  await memberItem.locator('input').nth(2).fill('QA Lead');
  await memberItem.getByRole('button', { name: 'Save' }).click();
  await expect(memberItem.locator('input').nth(2)).toHaveValue('QA Lead');

  await acceptNextDialog(page);
  await memberItem.getByRole('button', { name: 'Delete' }).click();
  await expect(items).toHaveCount(beforeCount);
});

test('AC-ENV-018-UI-02: test activities screen supports add/edit/delete flow', async ({ page }) => {
  await page.getByRole('button', { name: 'Test Activities' }).click();
  await expect(page.locator('#screen-settings-activities')).toBeVisible();

  const items = page.locator('#activityList .entity-item');
  const beforeCount = await items.count();
  const activityName = `Activity UI ${Date.now().toString().slice(-4)}`;
  await page.locator('#activityNameInput').fill(activityName);
  await page.locator('#activityDescInput').fill('UI generated activity');
  await page.getByRole('button', { name: 'Add Activity' }).click();

  await expect(items).toHaveCount(beforeCount + 1);
  let activityItem = items.last();
  await expect(activityItem.locator('input').first()).toHaveValue(activityName);

  await activityItem.locator('input').nth(1).fill('Updated description');
  await activityItem.getByRole('button', { name: 'Save' }).click();
  await expect(activityItem.locator('input').nth(1)).toHaveValue('Updated description');

  await acceptNextDialog(page);
  await activityItem.getByRole('button', { name: 'Delete' }).click();
  await expect(items).toHaveCount(beforeCount);
});

test('AC-ENV-027-UI-02 & AC-ENV-028-UI-02: applications can be managed and used as environment filters', async ({
  page
}) => {
  await page.getByRole('button', { name: 'Applications' }).click();
  await expect(page.locator('#screen-settings-applications')).toBeVisible();

  const appName = `App UI ${Date.now().toString().slice(-4)}`;
  await page.locator('#applicationNameInput').fill(appName);
  await page.getByRole('button', { name: 'Add Application' }).click();
  const appRow = page.locator('#applicationList .entity-item').last();
  await expect(appRow.locator('input')).toHaveValue(appName);
  const renamed = `${appName} X`;
  await appRow.locator('input').fill(renamed);
  await appRow.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('#applicationList .entity-item').last().locator('input')).toHaveValue(renamed);

  await page.getByRole('button', { name: 'Operations' }).click();
  const firstCard = page.locator('.env-card').first();
  await firstCard.click();
  await firstCard.locator('.lock-btn').click();
  await page.locator('#detailApplicationSelect').selectOption({ label: renamed });
  await page.locator('#detailTestActivitySelect').selectOption({ label: 'SIT' });
  await page.locator('#updateEnvBtn').click();

  await page.locator('#filterApplication').selectOption({ label: renamed });
  await expect(page.locator('.env-card')).toHaveCount(1);

  await page.locator('#filterApplication').selectOption('');
  await page.locator('#filterTestActivity').selectOption({ label: 'SIT' });
  await expect(page.locator('.env-card')).toHaveCount(1);

  await page.locator('#filterTestActivity').selectOption('');
  await page.locator('#filterHosting').selectOption('on-prem');
  await expect(page.locator('.env-card')).toHaveCount(1);

  await page.locator('#filterHosting').selectOption('');
  await firstCard.click();
  await firstCard.locator('.lock-btn').click();
  await page.locator('#detailApplicationSelect').selectOption([]);
  await page.locator('#updateEnvBtn').click();

  await page.getByRole('button', { name: 'Applications' }).click();
  const appRowAfter = page.locator('#applicationList .entity-item').last();
  await acceptNextDialog(page);
  await appRowAfter.getByRole('button', { name: 'Delete' }).click();
});

test('AC-ENV-019-UI-01 & AC-ENV-020-UI-01 & AC-ENV-021-UI-01: PI create/edit/delete and collapsible behavior', async ({ page }) => {
  await page.getByRole('button', { name: 'PI Calendar' }).click();
  await expect(page.locator('#screen-settings-pi')).toBeVisible();

  const cards = page.locator('#piList details.pi-card');
  const beforeCount = await cards.count();

  if (beforeCount > 0) {
    const firstCard = cards.first();
    await expect(firstCard).toHaveAttribute('open', '');
    await firstCard.locator('summary').click();
    await expect(firstCard).not.toHaveAttribute('open', '');
    await firstCard.locator('summary').click();
    await expect(firstCard).toHaveAttribute('open', '');
  }

  const piName = `PI UI ${Date.now().toString().slice(-4)}`;
  await page.locator('#piNameInput').fill(piName);
  await page.locator('#piStartDateInput').fill('2026-09-07');
  await page.getByRole('button', { name: 'Create PI Plan' }).click();

  await expect(cards).toHaveCount(beforeCount + 1);
  let piCard = cards.last();
  await expect(piCard).toBeVisible();
  await piCard.locator('summary').click();
  await expect(piCard).toHaveAttribute('open', '');

  const firstPhaseNameInput = piCard.locator('tbody tr').first().locator('td').nth(0).locator('input');
  await firstPhaseNameInput.fill('Sprint Custom');
  await piCard.getByRole('button', { name: 'Save Phase' }).first().click();
  await expect(page.locator('#toast')).toContainText('PI phase updated');

  piCard = cards.last();
  await piCard.locator('summary').click();
  await expect(piCard).toHaveAttribute('open', '');
  await expect(piCard.locator('tbody tr').first().locator('td').nth(0).locator('input')).toHaveValue('Sprint Custom');

  const phaseBeforeCount = await piCard.getByRole('button', { name: 'Delete Phase' }).count();
  await acceptNextDialog(page);
  await piCard.getByRole('button', { name: 'Delete Phase' }).first().click();
  await expect(page.locator('#toast')).toContainText('Phase deleted');
  piCard = cards.last();
  await piCard.locator('summary').click();
  await expect(piCard).toHaveAttribute('open', '');
  await expect(piCard.getByRole('button', { name: 'Delete Phase' })).toHaveCount(phaseBeforeCount - 1);

  await acceptNextDialog(page);
  await piCard.getByRole('button', { name: 'Delete PI' }).click();
  await expect(cards).toHaveCount(beforeCount);
});
