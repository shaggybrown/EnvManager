const state = {
  basePath: (window.__BASE_PATH__ || '').replace(/\/+$/, ''),
  at: new Date(),
  offsetDays: 0,
  currentScreen: 'operations',
  teams: [],
  teamMembers: [],
  testActivities: [],
  applications: [],
  piCalendars: [],
  environments: [],
  links: [],
  bookingsNear: [],
  filters: {
    applicationId: '',
    testActivityId: '',
    hosting: ''
  },
  selectedEnvironmentId: null,
  unlockedEnvironmentId: null,
  sprintIndex: new Map()
};

const els = {
  menuButtons: Array.from(document.querySelectorAll('.menu-btn')),
  screens: {
    operations: document.getElementById('screen-operations'),
    'settings-teams': document.getElementById('screen-settings-teams'),
    'settings-members': document.getElementById('screen-settings-members'),
    'settings-activities': document.getElementById('screen-settings-activities'),
    'settings-applications': document.getElementById('screen-settings-applications'),
    'settings-pi': document.getElementById('screen-settings-pi'),
    help: document.getElementById('screen-help')
  },
  filterApplication: document.getElementById('filterApplication'),
  filterTestActivity: document.getElementById('filterTestActivity'),
  filterHosting: document.getElementById('filterHosting'),
  mapArea: document.getElementById('mapArea'),
  linkLayer: document.getElementById('linkLayer'),
  snapshotSprint: document.getElementById('snapshotSprint'),
  snapshotDate: document.getElementById('snapshotDate'),
  dayOffset: document.getElementById('dayOffset'),
  offsetLabel: document.getElementById('offsetLabel'),
  refreshBtn: document.getElementById('refreshBtn'),
  teamSelect: document.getElementById('teamSelect'),
  envHostingSelect: document.getElementById('envHostingSelect'),
  envApplicationSelect: document.getElementById('envApplicationSelect'),
  envTestActivitySelect: document.getElementById('envTestActivitySelect'),
  fromEnvSelect: document.getElementById('fromEnvSelect'),
  toEnvSelect: document.getElementById('toEnvSelect'),
  linkList: document.getElementById('linkList'),
  bookingEnvSelect: document.getElementById('bookingEnvSelect'),
  bookingTeamSelect: document.getElementById('bookingTeamSelect'),
  environmentForm: document.getElementById('environmentForm'),
  linkForm: document.getElementById('linkForm'),
  bookingForm: document.getElementById('bookingForm'),
  bookingList: document.getElementById('bookingList'),
  envDetailForm: document.getElementById('envDetailForm'),
  envDetailHint: document.getElementById('envDetailHint'),
  updateEnvBtn: document.getElementById('updateEnvBtn'),
  detailName: document.getElementById('detailName'),
  detailLocation: document.getElementById('detailLocation'),
  detailPlatform: document.getElementById('detailPlatform'),
  detailHosting: document.getElementById('detailHosting'),
  detailTier: document.getElementById('detailTier'),
  detailTeamSelect: document.getElementById('detailTeamSelect'),
  detailApplicationSelect: document.getElementById('detailApplicationSelect'),
  detailTestActivitySelect: document.getElementById('detailTestActivitySelect'),
  teamForm: document.getElementById('teamForm'),
  teamNameInput: document.getElementById('teamNameInput'),
  teamList: document.getElementById('teamList'),
  memberForm: document.getElementById('memberForm'),
  memberNameInput: document.getElementById('memberNameInput'),
  memberEmailInput: document.getElementById('memberEmailInput'),
  memberRoleInput: document.getElementById('memberRoleInput'),
  memberTeamSelect: document.getElementById('memberTeamSelect'),
  memberList: document.getElementById('memberList'),
  activityForm: document.getElementById('activityForm'),
  activityNameInput: document.getElementById('activityNameInput'),
  activityDescInput: document.getElementById('activityDescInput'),
  activityList: document.getElementById('activityList'),
  applicationForm: document.getElementById('applicationForm'),
  applicationNameInput: document.getElementById('applicationNameInput'),
  applicationList: document.getElementById('applicationList'),
  piForm: document.getElementById('piForm'),
  piNameInput: document.getElementById('piNameInput'),
  piStartDateInput: document.getElementById('piStartDateInput'),
  piList: document.getElementById('piList'),
  toast: document.getElementById('toast')
};

const bookingStatusOptions = ['planned', 'active', 'done', 'canceled'];

init();

function init() {
  const now = new Date();
  els.snapshotDate.value = toLocalInputValue(now);

  for (const button of els.menuButtons) {
    button.addEventListener('click', () => {
      setScreen(button.dataset.screen);
    });
  }

  els.refreshBtn.addEventListener('click', () => {
    state.offsetDays = Number(els.dayOffset.value || 0);
    state.at = buildSnapshotDate();
    loadSnapshot();
  });

  els.snapshotSprint.addEventListener('change', () => {
    const selected = els.snapshotSprint.value;
    if (!selected) {
      return;
    }
    const startDate = state.sprintIndex.get(selected);
    if (!startDate) {
      return;
    }
    const currentTime = els.snapshotDate.value ? els.snapshotDate.value.slice(11, 16) : '09:00';
    els.snapshotDate.value = `${startDate}T${currentTime}`;
    els.dayOffset.value = '0';
    els.offsetLabel.textContent = '0d';
    state.offsetDays = 0;
    state.at = buildSnapshotDate();
    loadSnapshot();
  });

  els.dayOffset.addEventListener('input', () => {
    state.offsetDays = Number(els.dayOffset.value || 0);
    els.offsetLabel.textContent = `${state.offsetDays}d`;
  });

  els.snapshotDate.addEventListener('input', () => {
    if (els.snapshotSprint.value) {
      els.snapshotSprint.value = '';
    }
  });

  els.filterApplication.addEventListener('change', () => {
    state.filters.applicationId = els.filterApplication.value;
    renderMap();
  });

  els.filterTestActivity.addEventListener('change', () => {
    state.filters.testActivityId = els.filterTestActivity.value;
    renderMap();
  });

  els.filterHosting.addEventListener('change', () => {
    state.filters.hosting = els.filterHosting.value;
    renderMap();
  });

  els.environmentForm.addEventListener('submit', onCreateEnvironment);
  els.linkForm.addEventListener('submit', onCreateLink);
  els.bookingForm.addEventListener('submit', onCreateBooking);
  els.envDetailForm.addEventListener('submit', onUpdateEnvironmentDetails);

  els.teamForm.addEventListener('submit', onCreateTeam);
  els.memberForm.addEventListener('submit', onCreateTeamMember);
  els.activityForm.addEventListener('submit', onCreateTestActivity);
  els.applicationForm.addEventListener('submit', onCreateApplication);
  els.piForm.addEventListener('submit', onCreatePiCalendar);

  loadSnapshot();
}

function setScreen(screenKey) {
  state.currentScreen = screenKey;
  for (const [key, section] of Object.entries(els.screens)) {
    section.classList.toggle('active', key === screenKey);
  }
  for (const button of els.menuButtons) {
    button.classList.toggle('active', button.dataset.screen === screenKey);
  }
}

function buildSnapshotDate() {
  const base = els.snapshotDate.value ? new Date(els.snapshotDate.value) : new Date();
  base.setDate(base.getDate() + state.offsetDays);
  return base;
}

function apiUrl(path) {
  return `${state.basePath}${path}`;
}

async function fetchJson(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error || 'Request failed');
  }

  return body;
}

async function loadSnapshot() {
  try {
    const at = buildSnapshotDate();
    const data = await fetchJson(`/api/envmesh?at=${encodeURIComponent(at.toISOString())}`);

    // Keep a single client-side projection of backend state to drive all screens.
    state.at = new Date(data.at);
    state.teams = data.teams || [];
    state.teamMembers = data.teamMembers || [];
    state.testActivities = data.testActivities || [];
    state.applications = data.applications || [];
    state.piCalendars = data.piCalendars || [];
    state.environments = data.environments || [];
    state.links = data.links || [];
    state.bookingsNear = data.bookingsNear || [];

    if (state.selectedEnvironmentId && !state.environments.some((env) => env.id === state.selectedEnvironmentId)) {
      state.selectedEnvironmentId = null;
      state.unlockedEnvironmentId = null;
    }

    hydrateSelects();
    hydrateSprintSelect();
    renderMap();
    renderDetailPanel();
    renderBookings();
    renderTeams();
    renderTeamMembers();
    renderTestActivities();
    renderApplications();
    renderPiCalendars();
  } catch (error) {
    showToast(error.message, true);
  }
}

function hydrateSelect(selectEl, items, valueKey = 'id', labelBuilder = (item) => item.name) {
  const prev = selectEl.value;
  selectEl.innerHTML = '';
  for (const item of items) {
    const option = document.createElement('option');
    option.value = item[valueKey];
    option.textContent = labelBuilder(item);
    selectEl.appendChild(option);
  }
  if (prev) {
    selectEl.value = prev;
  }
}

function hydrateFilterSelect(selectEl, items, emptyLabel, valueKey = 'id', labelBuilder = (item) => item.name) {
  const prev = selectEl.value;
  selectEl.innerHTML = '';
  const empty = document.createElement('option');
  empty.value = '';
  empty.textContent = emptyLabel;
  selectEl.appendChild(empty);
  for (const item of items) {
    const option = document.createElement('option');
    option.value = item[valueKey];
    option.textContent = labelBuilder(item);
    selectEl.appendChild(option);
  }
  selectEl.value = prev || '';
}

function hydrateSelects() {
  hydrateSelect(els.teamSelect, state.teams);
  hydrateSelect(els.bookingTeamSelect, state.teams);
  hydrateSelect(els.detailTeamSelect, state.teams);
  hydrateSelect(els.memberTeamSelect, state.teams);
  hydrateSelect(els.envApplicationSelect, state.applications, 'id', (app) => app.name);
  hydrateSelect(els.detailApplicationSelect, state.applications, 'id', (app) => app.name);
  hydrateSelect(els.envTestActivitySelect, state.testActivities, 'id', (activity) => activity.name);
  hydrateSelect(els.detailTestActivitySelect, state.testActivities, 'id', (activity) => activity.name);
  hydrateFilterSelect(els.filterApplication, state.applications, 'All applications', 'id', (app) => app.name);
  hydrateFilterSelect(els.filterTestActivity, state.testActivities, 'All test types', 'id', (activity) => activity.name);
  hydrateSelect(els.fromEnvSelect, state.environments, 'id', (env) => env.name);
  hydrateSelect(els.toEnvSelect, state.environments, 'id', (env) => env.name);
  hydrateSelect(els.bookingEnvSelect, state.environments, 'id', (env) => env.name);

  els.filterApplication.value = state.filters.applicationId;
  els.filterTestActivity.value = state.filters.testActivityId;
  els.filterHosting.value = state.filters.hosting;
}

function hydrateSprintSelect() {
  const prev = els.snapshotSprint.value;
  state.sprintIndex = new Map();
  els.snapshotSprint.innerHTML = '<option value=\"\">Custom Date/Time</option>';

  for (const pi of state.piCalendars) {
    const piName = pi.name || `PI ${pi.startDate || ''}`.trim();
    for (const phase of pi.phases || []) {
      const key = `${pi.id}::${phase.id}`;
      const option = document.createElement('option');
      option.value = key;
      option.textContent = `${piName} - ${phase.name}`;
      els.snapshotSprint.appendChild(option);
      state.sprintIndex.set(key, phase.startDate);
    }
  }

  if (prev && state.sprintIndex.has(prev)) {
    els.snapshotSprint.value = prev;
  }
}

function badgeClass(status) {
  if (status === 'down') {
    return 'bad';
  }
  if (status === 'maintenance' || status === 'in-use') {
    return 'warn';
  }
  return 'ok';
}

function getFilteredEnvironments() {
  // Filters are intentionally conjunctive so users can narrow down precisely.
  return state.environments.filter((env) => {
    if (state.filters.hosting && env.hosting !== state.filters.hosting) {
      return false;
    }
    if (state.filters.applicationId && !(env.applicationIds || []).includes(state.filters.applicationId)) {
      return false;
    }
    if (state.filters.testActivityId && !(env.testActivityIds || []).includes(state.filters.testActivityId)) {
      return false;
    }
    return true;
  });
}

function renderMap() {
  for (const card of els.mapArea.querySelectorAll('.env-card')) {
    card.remove();
  }

  const filteredEnvironments = getFilteredEnvironments();
  const visibleIds = new Set(filteredEnvironments.map((env) => env.id));
  if (state.selectedEnvironmentId && !visibleIds.has(state.selectedEnvironmentId)) {
    state.selectedEnvironmentId = null;
    state.unlockedEnvironmentId = null;
  }

  for (const env of filteredEnvironments) {
    const isSelected = state.selectedEnvironmentId === env.id;
    const isUnlocked = state.unlockedEnvironmentId === env.id;

    const card = document.createElement('article');
    card.className = `env-card${isSelected ? ' selected' : ''}`;
    card.style.left = `${env.x}px`;
    card.style.top = `${env.y}px`;
    card.dataset.id = env.id;

    const lockLabel = isUnlocked ? 'Unlock is active. Click to lock.' : 'Locked. Click to unlock editing.';
    card.innerHTML = `
      <div class="card-head">
        <div class="name">${escapeHtml(env.name)}</div>
        <button class="lock-btn${isUnlocked ? ' unlocked' : ''}" type="button" aria-label="${lockLabel}" title="${lockLabel}">${isUnlocked ? '🔓' : '🔒'}</button>
      </div>
      <div class="meta">${escapeHtml(env.location)} | ${escapeHtml(env.platform)}</div>
      <div class="meta">Hosting: ${escapeHtml(env.hosting || 'cloud')} | Tier: ${escapeHtml(env.accountTier)}</div>
      <div class="meta">Team: ${escapeHtml(env.team)} | Apps: ${escapeHtml((env.applicationNames || []).join(', ') || 'None')}</div>
      <div class="meta">Test Types: ${escapeHtml((env.testActivityNames || []).join(', ') || 'None')}</div>
      <div class="badges">
        <span class="badge ${badgeClass(env.status)}">Status: ${escapeHtml(env.status)}</span>
        <span class="badge">Usage: ${env.usage}%</span>
      </div>
    `;

    // Card click selects context; lock button click only toggles edit lock state.
    card.addEventListener('click', (event) => {
      if (event.target.closest('.lock-btn')) {
        return;
      }
      state.selectedEnvironmentId = env.id;
      renderMap();
      renderDetailPanel();
    });

    const lockBtn = card.querySelector('.lock-btn');
    lockBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      state.selectedEnvironmentId = env.id;
      state.unlockedEnvironmentId = isUnlocked ? null : env.id;
      renderMap();
      renderDetailPanel();
    });

    wireDrag(card, env);
    els.mapArea.appendChild(card);
  }

  drawLinks(visibleIds);
  renderLinkManager();
}

function drawLinks(visibleIds = null) {
  els.linkLayer.innerHTML = '';

  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
  marker.setAttribute('id', 'arrow');
  marker.setAttribute('viewBox', '0 0 10 10');
  marker.setAttribute('refX', '8');
  marker.setAttribute('refY', '5');
  marker.setAttribute('markerWidth', '6');
  marker.setAttribute('markerHeight', '6');
  marker.setAttribute('orient', 'auto');

  const arrowPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  arrowPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
  arrowPath.setAttribute('fill', '#62758b');
  marker.appendChild(arrowPath);
  defs.appendChild(marker);
  els.linkLayer.appendChild(defs);

  for (const link of state.links) {
    if (visibleIds && (!visibleIds.has(link.fromEnvironmentId) || !visibleIds.has(link.toEnvironmentId))) {
      continue;
    }
    const fromEl = els.mapArea.querySelector(`.env-card[data-id="${link.fromEnvironmentId}"]`);
    const toEl = els.mapArea.querySelector(`.env-card[data-id="${link.toEnvironmentId}"]`);
    if (!fromEl || !toEl) {
      continue;
    }

    const from = cardCenter(fromEl);
    const to = cardCenter(toEl);

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', from.x);
    line.setAttribute('y1', from.y);
    line.setAttribute('x2', to.x);
    line.setAttribute('y2', to.y);
    line.setAttribute('stroke', '#62758b');
    line.setAttribute('stroke-width', '2');
    line.setAttribute('marker-end', 'url(#arrow)');
    els.linkLayer.appendChild(line);

    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', (from.x + to.x) / 2 + 5);
    label.setAttribute('y', (from.y + to.y) / 2 - 4);
    label.setAttribute('font-size', '12');
    label.setAttribute('fill', '#41556d');
    label.textContent = link.label;
    els.linkLayer.appendChild(label);
  }
}

function cardCenter(cardEl) {
  const left = Number.parseFloat(cardEl.style.left || '0');
  const top = Number.parseFloat(cardEl.style.top || '0');
  return { x: left + 105, y: top + 46 };
}

function wireDrag(card, env) {
  let dragging = false;
  let dx = 0;
  let dy = 0;

  card.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.lock-btn')) {
      return;
    }
    dragging = true;
    card.setPointerCapture(event.pointerId);
    dx = event.clientX - Number.parseFloat(card.style.left || '0');
    dy = event.clientY - Number.parseFloat(card.style.top || '0');
  });

  card.addEventListener('pointermove', (event) => {
    if (!dragging) {
      return;
    }

    const maxX = els.mapArea.clientWidth - card.offsetWidth;
    const maxY = els.mapArea.clientHeight - card.offsetHeight;

    const nextX = clamp(event.clientX - dx, 0, maxX);
    const nextY = clamp(event.clientY - dy, 0, maxY);

    card.style.left = `${nextX}px`;
    card.style.top = `${nextY}px`;
    drawLinks();
  });

  card.addEventListener('pointerup', async () => {
    if (!dragging) {
      return;
    }
    dragging = false;

    const x = Number.parseFloat(card.style.left || '0');
    const y = Number.parseFloat(card.style.top || '0');
    env.x = x;
    env.y = y;

    try {
      await fetchJson(`/api/envmesh/environments/${encodeURIComponent(env.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ x, y })
      });
    } catch (error) {
      showToast(error.message, true);
    }
  });
}

function setSelectedOptions(selectEl, values) {
  const selected = new Set(values || []);
  for (const option of selectEl.options) {
    option.selected = selected.has(option.value);
  }
}

function getSelectedValues(selectEl) {
  return Array.from(selectEl.selectedOptions).map((option) => option.value);
}

function renderDetailPanel() {
  const selected = state.environments.find((env) => env.id === state.selectedEnvironmentId);
  const unlocked = selected && state.unlockedEnvironmentId === selected.id;

  if (!selected) {
    els.envDetailHint.textContent = 'Select an environment card, then use its padlock to unlock edits.';
    els.detailName.value = '';
    els.detailLocation.value = '';
    els.detailPlatform.value = '';
    els.detailHosting.value = 'cloud';
    els.detailTier.value = '';
    setSelectedOptions(els.detailApplicationSelect, []);
    setSelectedOptions(els.detailTestActivitySelect, []);
    setDetailDisabled(true);
    return;
  }

  els.detailName.value = selected.name;
  els.detailLocation.value = selected.location;
  els.detailPlatform.value = selected.platform;
  els.detailHosting.value = selected.hosting || 'cloud';
  els.detailTier.value = selected.accountTier;
  els.detailTeamSelect.value = selected.teamId;
  setSelectedOptions(els.detailApplicationSelect, selected.applicationIds || []);
  setSelectedOptions(els.detailTestActivitySelect, selected.testActivityIds || []);

  if (unlocked) {
    els.envDetailHint.textContent = `${selected.name} is unlocked. Update values and save to auto-lock.`;
  } else {
    els.envDetailHint.textContent = `${selected.name} is locked. Click its card padlock to unlock editing.`;
  }

  setDetailDisabled(!unlocked);
}

function setDetailDisabled(disabled) {
  els.detailName.disabled = disabled;
  els.detailLocation.disabled = disabled;
  els.detailPlatform.disabled = disabled;
  els.detailHosting.disabled = disabled;
  els.detailTier.disabled = disabled;
  els.detailTeamSelect.disabled = disabled;
  els.detailApplicationSelect.disabled = disabled;
  els.detailTestActivitySelect.disabled = disabled;
  els.updateEnvBtn.disabled = disabled;
}

async function onUpdateEnvironmentDetails(event) {
  event.preventDefault();

  const selectedId = state.selectedEnvironmentId;
  // Metadata edits are blocked unless the selected environment is explicitly unlocked.
  if (!selectedId || state.unlockedEnvironmentId !== selectedId) {
    showToast('Unlock the environment padlock before editing.', true);
    return;
  }

  const payload = {
    name: els.detailName.value.trim(),
    location: els.detailLocation.value.trim(),
    platform: els.detailPlatform.value.trim(),
    hosting: els.detailHosting.value,
    accountTier: els.detailTier.value.trim(),
    teamId: els.detailTeamSelect.value,
    applicationIds: getSelectedValues(els.detailApplicationSelect),
    testActivityIds: getSelectedValues(els.detailTestActivitySelect)
  };

  try {
    await fetchJson(`/api/envmesh/environments/${encodeURIComponent(selectedId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });

    state.unlockedEnvironmentId = null;
    showToast('Environment updated and locked');
    await loadSnapshot();
  } catch (error) {
    showToast(error.message, true);
  }
}

async function onCreateEnvironment(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const payload = {
    name: String(formData.get('name') || '').trim(),
    location: String(formData.get('location') || '').trim(),
    platform: String(formData.get('platform') || '').trim(),
    hosting: String(formData.get('hosting') || 'cloud'),
    accountTier: String(formData.get('accountTier') || '').trim(),
    teamId: String(formData.get('teamId') || ''),
    applicationIds: getSelectedValues(els.envApplicationSelect),
    testActivityIds: getSelectedValues(els.envTestActivitySelect)
  };

  try {
    await fetchJson('/api/envmesh/environments', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    event.target.reset();
    await loadSnapshot();
    showToast('Environment created');
  } catch (error) {
    showToast(error.message, true);
  }
}

async function onCreateLink(event) {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());

  try {
    await fetchJson('/api/envmesh/links', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    event.target.reset();
    await loadSnapshot();
    showToast('Link created');
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderLinkManager() {
  els.linkList.innerHTML = '';

  for (const link of state.links) {
    const li = document.createElement('li');
    li.className = 'entity-item';

    const form = document.createElement('form');
    form.className = 'inline-form';

    const fromSelect = document.createElement('select');
    const toSelect = document.createElement('select');
    hydrateSelect(fromSelect, state.environments, 'id', (env) => env.name);
    hydrateSelect(toSelect, state.environments, 'id', (env) => env.name);
    fromSelect.value = link.fromEnvironmentId;
    toSelect.value = link.toEnvironmentId;

    const labelInput = document.createElement('input');
    labelInput.value = link.label;
    labelInput.required = true;

    const spacer = document.createElement('div');
    spacer.textContent = '';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.textContent = 'Save';
    saveBtn.title = 'Save link direction or label changes.';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-danger';
    deleteBtn.textContent = 'Delete';
    deleteBtn.title = 'Remove this link between environments.';

    form.appendChild(fromSelect);
    form.appendChild(toSelect);
    form.appendChild(labelInput);
    form.appendChild(spacer);
    form.appendChild(saveBtn);
    form.appendChild(deleteBtn);
    li.appendChild(form);
    els.linkList.appendChild(li);

    form.addEventListener('submit', async (submitEvent) => {
      submitEvent.preventDefault();
      try {
        await fetchJson(`/api/envmesh/links/${encodeURIComponent(link.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fromEnvironmentId: fromSelect.value,
            toEnvironmentId: toSelect.value,
            label: labelInput.value.trim()
          })
        });
        await loadSnapshot();
        showToast('Link updated');
      } catch (error) {
        showToast(error.message, true);
      }
    });

    deleteBtn.addEventListener('click', async () => {
      if (!window.confirm(`Delete link "${link.label}"?`)) {
        return;
      }
      try {
        await fetchJson(`/api/envmesh/links/${encodeURIComponent(link.id)}`, {
          method: 'DELETE'
        });
        await loadSnapshot();
        showToast('Link deleted');
      } catch (error) {
        showToast(error.message, true);
      }
    });
  }
}

async function onCreateBooking(event) {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(event.target).entries());
  const payload = {
    ...formData,
    start: toIsoFromLocal(formData.start),
    end: toIsoFromLocal(formData.end)
  };

  try {
    await fetchJson('/api/envmesh/bookings', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    event.target.reset();
    await loadSnapshot();
    showToast('Booking created');
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderBookings() {
  els.bookingList.innerHTML = '';

  if (!state.bookingsNear.length) {
    const item = document.createElement('li');
    item.textContent = 'No nearby bookings';
    els.bookingList.appendChild(item);
    return;
  }

  for (const booking of state.bookingsNear) {
    const env = state.environments.find((item) => item.id === booking.environmentId);
    const team = state.teams.find((item) => item.id === booking.teamId);

    const li = document.createElement('li');
    li.className = 'booking-item';

    const select = document.createElement('select');
    for (const optionValue of bookingStatusOptions) {
      const option = document.createElement('option');
      option.value = optionValue;
      option.textContent = optionValue;
      if (optionValue === booking.status) {
        option.selected = true;
      }
      select.appendChild(option);
    }

    select.addEventListener('change', async () => {
      try {
        await fetchJson(`/api/envmesh/bookings/${encodeURIComponent(booking.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: select.value })
        });
        showToast('Booking status updated');
        await loadSnapshot();
      } catch (error) {
        showToast(error.message, true);
      }
    });

    li.innerHTML = `
      <div><strong>${escapeHtml(booking.title)}</strong></div>
      <div class="line">${escapeHtml(env ? env.name : booking.environmentId)} | ${escapeHtml(team ? team.name : booking.teamId)} | ${escapeHtml(booking.testType)}</div>
      <div class="line">${formatIso(booking.start)} - ${formatIso(booking.end)}</div>
    `;

    li.appendChild(select);
    els.bookingList.appendChild(li);
  }
}

async function onCreateTeam(event) {
  event.preventDefault();
  const name = els.teamNameInput.value.trim();
  if (!name) {
    showToast('Team name is required.', true);
    return;
  }

  try {
    await fetchJson('/api/envmesh/teams', {
      method: 'POST',
      body: JSON.stringify({ name })
    });
    event.target.reset();
    await loadSnapshot();
    showToast('Team added');
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderTeams() {
  els.teamList.innerHTML = '';

  for (const team of state.teams) {
    const li = document.createElement('li');
    li.className = 'entity-item';

    const form = document.createElement('form');
    form.className = 'team-inline-form';

    const input = document.createElement('input');
    input.name = 'name';
    input.value = team.name;
    input.required = true;

    const button = document.createElement('button');
    button.type = 'submit';
    button.textContent = 'Save';
    // Keep action hints discoverable with native hover tips on generated controls.
    button.title = 'Save updated team name.';
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-danger';
    deleteButton.textContent = 'Delete';
    deleteButton.title = 'Delete this team if it is not referenced by environments, bookings, or members.';

    form.appendChild(input);
    form.appendChild(button);
    form.appendChild(deleteButton);
    li.appendChild(form);
    els.teamList.appendChild(li);

    form.addEventListener('submit', async (submitEvent) => {
      submitEvent.preventDefault();
      try {
        await fetchJson(`/api/envmesh/teams/${encodeURIComponent(team.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ name: input.value.trim() })
        });
        await loadSnapshot();
        showToast('Team updated');
      } catch (error) {
        showToast(error.message, true);
      }
    });

    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(`Delete team "${team.name}"?`)) {
        return;
      }
      try {
        await fetchJson(`/api/envmesh/teams/${encodeURIComponent(team.id)}`, {
          method: 'DELETE'
        });
        await loadSnapshot();
        showToast('Team deleted');
      } catch (error) {
        showToast(error.message, true);
      }
    });
  }
}

async function onCreateTeamMember(event) {
  event.preventDefault();
  const payload = {
    name: els.memberNameInput.value.trim(),
    email: els.memberEmailInput.value.trim(),
    role: els.memberRoleInput.value.trim(),
    teamId: els.memberTeamSelect.value
  };

  try {
    await fetchJson('/api/envmesh/team-members', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    event.target.reset();
    await loadSnapshot();
    showToast('Team member added');
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderTeamMembers() {
  els.memberList.innerHTML = '';

  for (const member of state.teamMembers) {
    const li = document.createElement('li');
    li.className = 'entity-item';

    const form = document.createElement('form');
    form.className = 'inline-form';

    const nameInput = document.createElement('input');
    nameInput.value = member.name || '';
    nameInput.required = true;

    const emailInput = document.createElement('input');
    emailInput.value = member.email || '';

    const roleInput = document.createElement('input');
    roleInput.value = member.role || '';
    roleInput.required = true;

    const teamSelect = document.createElement('select');
    for (const team of state.teams) {
      const option = document.createElement('option');
      option.value = team.id;
      option.textContent = team.name;
      if (team.id === member.teamId) {
        option.selected = true;
      }
      teamSelect.appendChild(option);
    }

    const button = document.createElement('button');
    button.type = 'submit';
    button.textContent = 'Save';
    button.title = 'Save updates to this team member.';
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-danger';
    deleteButton.textContent = 'Delete';
    deleteButton.title = 'Delete this team member.';

    form.appendChild(nameInput);
    form.appendChild(emailInput);
    form.appendChild(roleInput);
    form.appendChild(teamSelect);
    form.appendChild(button);
    form.appendChild(deleteButton);
    li.appendChild(form);
    els.memberList.appendChild(li);

    form.addEventListener('submit', async (submitEvent) => {
      submitEvent.preventDefault();
      try {
        await fetchJson(`/api/envmesh/team-members/${encodeURIComponent(member.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            role: roleInput.value.trim(),
            teamId: teamSelect.value
          })
        });
        await loadSnapshot();
        showToast('Team member updated');
      } catch (error) {
        showToast(error.message, true);
      }
    });

    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(`Delete team member "${member.name}"?`)) {
        return;
      }
      try {
        await fetchJson(`/api/envmesh/team-members/${encodeURIComponent(member.id)}`, {
          method: 'DELETE'
        });
        await loadSnapshot();
        showToast('Team member deleted');
      } catch (error) {
        showToast(error.message, true);
      }
    });
  }
}

async function onCreateTestActivity(event) {
  event.preventDefault();
  const payload = {
    name: els.activityNameInput.value.trim(),
    description: els.activityDescInput.value.trim()
  };

  try {
    await fetchJson('/api/envmesh/test-activities', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    event.target.reset();
    await loadSnapshot();
    showToast('Test activity added');
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderTestActivities() {
  els.activityList.innerHTML = '';

  for (const activity of state.testActivities) {
    const li = document.createElement('li');
    li.className = 'entity-item';

    const form = document.createElement('form');
    form.className = 'inline-form';

    const nameInput = document.createElement('input');
    nameInput.value = activity.name || '';
    nameInput.required = true;

    const descInput = document.createElement('input');
    descInput.value = activity.description || '';

    const spacer1 = document.createElement('div');
    const spacer2 = document.createElement('div');

    const button = document.createElement('button');
    button.type = 'submit';
    button.textContent = 'Save';
    button.title = 'Save updates to this test activity.';
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-danger';
    deleteButton.textContent = 'Delete';
    deleteButton.title = 'Delete this test activity if no bookings reference it.';

    form.appendChild(nameInput);
    form.appendChild(descInput);
    form.appendChild(spacer1);
    form.appendChild(spacer2);
    form.appendChild(button);
    form.appendChild(deleteButton);
    li.appendChild(form);
    els.activityList.appendChild(li);

    form.addEventListener('submit', async (submitEvent) => {
      submitEvent.preventDefault();
      try {
        await fetchJson(`/api/envmesh/test-activities/${encodeURIComponent(activity.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: nameInput.value.trim(),
            description: descInput.value.trim()
          })
        });
        await loadSnapshot();
        showToast('Test activity updated');
      } catch (error) {
        showToast(error.message, true);
      }
    });

    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(`Delete test activity "${activity.name}"?`)) {
        return;
      }
      try {
        await fetchJson(`/api/envmesh/test-activities/${encodeURIComponent(activity.id)}`, {
          method: 'DELETE'
        });
        await loadSnapshot();
        showToast('Test activity deleted');
      } catch (error) {
        showToast(error.message, true);
      }
    });
  }
}

async function onCreateApplication(event) {
  event.preventDefault();
  const payload = {
    name: els.applicationNameInput.value.trim()
  };

  try {
    await fetchJson('/api/envmesh/applications', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    event.target.reset();
    await loadSnapshot();
    showToast('Application added');
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderApplications() {
  els.applicationList.innerHTML = '';

  for (const app of state.applications) {
    const li = document.createElement('li');
    li.className = 'entity-item';

    const form = document.createElement('form');
    form.className = 'team-inline-form';

    const input = document.createElement('input');
    input.value = app.name;
    input.required = true;

    const saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.textContent = 'Save';
    saveBtn.title = 'Save updated application name.';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-danger';
    deleteBtn.textContent = 'Delete';
    deleteBtn.title = 'Delete this application if no environment references it.';

    form.appendChild(input);
    form.appendChild(saveBtn);
    form.appendChild(deleteBtn);
    li.appendChild(form);
    els.applicationList.appendChild(li);

    form.addEventListener('submit', async (submitEvent) => {
      submitEvent.preventDefault();
      try {
        await fetchJson(`/api/envmesh/applications/${encodeURIComponent(app.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ name: input.value.trim() })
        });
        await loadSnapshot();
        showToast('Application updated');
      } catch (error) {
        showToast(error.message, true);
      }
    });

    deleteBtn.addEventListener('click', async () => {
      if (!window.confirm(`Delete application "${app.name}"?`)) {
        return;
      }
      try {
        await fetchJson(`/api/envmesh/applications/${encodeURIComponent(app.id)}`, {
          method: 'DELETE'
        });
        await loadSnapshot();
        showToast('Application deleted');
      } catch (error) {
        showToast(error.message, true);
      }
    });
  }
}

async function onCreatePiCalendar(event) {
  event.preventDefault();
  const payload = {
    name: els.piNameInput.value.trim(),
    startDate: els.piStartDateInput.value
  };

  try {
    await fetchJson('/api/envmesh/pi-calendars', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    event.target.reset();
    await loadSnapshot();
    showToast('PI calendar created');
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderPiCalendars() {
  els.piList.innerHTML = '';

  state.piCalendars.forEach((pi, index) => {
    const card = document.createElement('details');
    card.className = 'pi-card';
    if (index === 0) {
      card.open = true;
    }

    const summary = document.createElement('summary');
    summary.textContent = `${pi.name || `PI ${pi.startDate}`} (${pi.startDate || 'No start date'})`;

    const headForm = document.createElement('form');
    headForm.className = 'pi-head-form';
    const nameInput = document.createElement('input');
    nameInput.value = pi.name || '';

    const startInput = document.createElement('input');
    startInput.type = 'date';
    startInput.value = pi.startDate || '';

    const regenBtn = document.createElement('button');
    regenBtn.type = 'submit';
    regenBtn.textContent = 'Save / Rebuild';
    regenBtn.title = 'Save PI header changes and rebuild sprint plan when start date changes.';
    const deletePiBtn = document.createElement('button');
    deletePiBtn.type = 'button';
    deletePiBtn.className = 'btn-danger';
    deletePiBtn.textContent = 'Delete PI';
    deletePiBtn.title = 'Delete this PI and all of its sprint phases.';

    headForm.appendChild(nameInput);
    headForm.appendChild(startInput);
    headForm.appendChild(regenBtn);
    headForm.appendChild(deletePiBtn);

    const table = document.createElement('table');
    table.className = 'pi-table';
    table.innerHTML = '<thead><tr><th>Phase</th><th>Start</th><th>End</th><th>Action</th></tr></thead>';

    const tbody = document.createElement('tbody');

    (pi.phases || []).forEach((phase, index) => {
      const tr = document.createElement('tr');
      const phaseName = document.createElement('input');
      phaseName.value = phase.name;
      const phaseStart = document.createElement('input');
      phaseStart.type = 'date';
      phaseStart.value = phase.startDate;
      const phaseEnd = document.createElement('input');
      phaseEnd.type = 'date';
      phaseEnd.value = phase.endDate;

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'row-save';
      saveBtn.textContent = 'Save Phase';
      saveBtn.title = 'Save edits for this specific sprint phase.';
      const deletePhaseBtn = document.createElement('button');
      deletePhaseBtn.type = 'button';
      deletePhaseBtn.className = 'row-save btn-danger';
      deletePhaseBtn.textContent = 'Delete Phase';
      deletePhaseBtn.title = 'Delete this sprint phase from the PI.';
      // Save Phase patches only one row by rebuilding phase array with one updated item.
      saveBtn.addEventListener('click', async () => {
        const phases = (pi.phases || []).map((item, phaseIndex) => {
          if (phaseIndex !== index) {
            return item;
          }
          return {
            ...item,
            name: phaseName.value.trim(),
            startDate: phaseStart.value,
            endDate: phaseEnd.value
          };
        });

        try {
          await fetchJson(`/api/envmesh/pi-calendars/${encodeURIComponent(pi.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ phases })
          });
          await loadSnapshot();
          showToast('PI phase updated');
        } catch (error) {
          showToast(error.message, true);
        }
      });
      deletePhaseBtn.addEventListener('click', async () => {
        if (!window.confirm(`Delete phase "${phase.name}"?`)) {
          return;
        }
        try {
          await fetchJson(
            `/api/envmesh/pi-calendars/${encodeURIComponent(pi.id)}/phases/${encodeURIComponent(phase.id)}`,
            {
              method: 'DELETE'
            }
          );
          await loadSnapshot();
          showToast('Phase deleted');
        } catch (error) {
          showToast(error.message, true);
        }
      });

      tr.innerHTML = '<td></td><td></td><td></td><td></td>';
      tr.children[0].appendChild(phaseName);
      tr.children[1].appendChild(phaseStart);
      tr.children[2].appendChild(phaseEnd);
      tr.children[3].appendChild(saveBtn);
      tr.children[3].appendChild(deletePhaseBtn);
      tbody.appendChild(tr);
    });

    const gapTr = document.createElement('tr');
    const gapLabel = document.createElement('input');
    gapLabel.value = 'PI Gap';
    gapLabel.disabled = true;
    const gapStart = document.createElement('input');
    gapStart.type = 'date';
    gapStart.value = pi.gapStartDate || '';
    const gapEnd = document.createElement('input');
    gapEnd.type = 'date';
    gapEnd.value = pi.gapEndDate || '';
    const gapSave = document.createElement('button');
    gapSave.type = 'button';
    gapSave.className = 'row-save';
    gapSave.textContent = 'Save Gap';
    gapSave.title = 'Save PI planning gap date range.';
    // Gap dates are edited separately from phase rows for quick planning adjustments.
    gapSave.addEventListener('click', async () => {
      try {
        await fetchJson(`/api/envmesh/pi-calendars/${encodeURIComponent(pi.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ gapStartDate: gapStart.value, gapEndDate: gapEnd.value })
        });
        await loadSnapshot();
        showToast('PI gap updated');
      } catch (error) {
        showToast(error.message, true);
      }
    });

    gapTr.innerHTML = '<td></td><td></td><td></td><td></td>';
    gapTr.children[0].appendChild(gapLabel);
    gapTr.children[1].appendChild(gapStart);
    gapTr.children[2].appendChild(gapEnd);
    gapTr.children[3].appendChild(gapSave);
    tbody.appendChild(gapTr);

    table.appendChild(tbody);

    card.appendChild(summary);
    card.appendChild(headForm);
    card.appendChild(table);
    els.piList.appendChild(card);

    headForm.addEventListener('submit', async (submitEvent) => {
      submitEvent.preventDefault();
      try {
        await fetchJson(`/api/envmesh/pi-calendars/${encodeURIComponent(pi.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ name: nameInput.value.trim(), startDate: startInput.value })
        });
        await loadSnapshot();
        showToast('PI calendar updated');
      } catch (error) {
        showToast(error.message, true);
      }
    });

    deletePiBtn.addEventListener('click', async () => {
      if (!window.confirm(`Delete entire PI "${pi.name}"?`)) {
        return;
      }
      try {
        await fetchJson(`/api/envmesh/pi-calendars/${encodeURIComponent(pi.id)}`, {
          method: 'DELETE'
        });
        await loadSnapshot();
        showToast('PI deleted');
      } catch (error) {
        showToast(error.message, true);
      }
    });
  });
}

function showToast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.style.background = isError ? '#923342' : '#2f4f67';
  els.toast.classList.add('show');
  setTimeout(() => els.toast.classList.remove('show'), 1700);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIsoFromLocal(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function formatIso(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
