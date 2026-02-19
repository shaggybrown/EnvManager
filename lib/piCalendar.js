function isDateOnly(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
}

function dateOnlyToUtcDate(value) {
  if (!isDateOnly(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatUtcDateOnly(date) {
  return date.toISOString().slice(0, 10);
}

function addUtcDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function isWeekend(date) {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

function addBusinessDays(startDate, businessDays) {
  const next = new Date(startDate);
  let remaining = businessDays;
  while (remaining > 0) {
    next.setUTCDate(next.getUTCDate() + 1);
    if (!isWeekend(next)) {
      remaining -= 1;
    }
  }
  return next;
}

function nextMondayAfter(date) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + 1);
  while (next.getUTCDay() !== 1) {
    next.setUTCDate(next.getUTCDate() + 1);
  }
  return next;
}

function buildPiPlan(startDate, generateId = defaultGenerateId) {
  const start = dateOnlyToUtcDate(startDate);
  if (!start) {
    return null;
  }

  // PI model:
  // - Sprint 0..4 + Hardening Sprint
  // - each sprint is 10 business days (Mon-Fri, ignore holidays)
  // - each next sprint starts on the Monday after prior sprint end
  // - followed by a 1-work-week planning gap between PIs
  const phaseNames = ['Sprint 0', 'Sprint 1', 'Sprint 2', 'Sprint 3', 'Sprint 4', 'Hardening Sprint'];
  const phases = [];
  let cursor = start;

  for (const name of phaseNames) {
    const phaseStart = cursor;
    const phaseEnd = addBusinessDays(phaseStart, 9);

    phases.push({
      id: generateId('phase'),
      name,
      startDate: formatUtcDateOnly(phaseStart),
      endDate: formatUtcDateOnly(phaseEnd)
    });

    cursor = nextMondayAfter(phaseEnd);
  }

  const gapStart = cursor;
  const gapEnd = addBusinessDays(gapStart, 4);

  return {
    startDate,
    phases,
    gapStartDate: formatUtcDateOnly(gapStart),
    gapEndDate: formatUtcDateOnly(gapEnd)
  };
}

function validatePiPhases(phases) {
  if (!Array.isArray(phases) || phases.length === 0) {
    return 'phases must be a non-empty array';
  }

  for (const phase of phases) {
    const name = String(phase.name || '').trim();
    if (!name) {
      return 'Each phase must have a name';
    }
    if (!isDateOnly(phase.startDate) || !isDateOnly(phase.endDate)) {
      return 'Each phase must have valid startDate and endDate (YYYY-MM-DD)';
    }
    const start = dateOnlyToUtcDate(phase.startDate);
    const end = dateOnlyToUtcDate(phase.endDate);
    if (!start || !end || start > end) {
      return 'Each phase startDate must be on or before endDate';
    }
  }

  return null;
}

function defaultGenerateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

module.exports = {
  isDateOnly,
  dateOnlyToUtcDate,
  formatUtcDateOnly,
  addUtcDays,
  addBusinessDays,
  nextMondayAfter,
  buildPiPlan,
  validatePiPhases
};
