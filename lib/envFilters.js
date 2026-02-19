function filterEnvironments(environments, filters = {}) {
  const applicationId = String(filters.applicationId || '');
  const testActivityId = String(filters.testActivityId || '');
  const hosting = String(filters.hosting || '');

  return (environments || []).filter((env) => {
    if (hosting && String(env.hosting || '') !== hosting) {
      return false;
    }
    if (applicationId) {
      const appIds = Array.isArray(env.applicationIds) ? env.applicationIds : [];
      if (!appIds.includes(applicationId)) {
        return false;
      }
    }
    if (testActivityId) {
      const testIds = Array.isArray(env.testActivityIds) ? env.testActivityIds : [];
      if (!testIds.includes(testActivityId)) {
        return false;
      }
    }
    return true;
  });
}

module.exports = {
  filterEnvironments
};
