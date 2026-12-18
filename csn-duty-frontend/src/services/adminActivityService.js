import apiClient from './apiClient';

function buildCleanParams(params = {}) {
  const clean = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'ALL') {
      clean[key] = val;
    }
  });
  return clean;
}

const adminActivityService = {
  /** GET /api/admin/activity-logs -> AdminActivityPageResponse */
  async getActivityLogs(params = {}) {
    const { data } = await apiClient.get('/api/admin/activity-logs', {
      params: buildCleanParams(params),
    });
    return data;
  },

  /** GET /api/admin/activity-logs/summary -> AdminActivitySummaryResponse */
  async getSummary() {
    const { data } = await apiClient.get('/api/admin/activity-logs/summary');
    return data;
  },

  /** GET /api/admin/activity-logs/admins -> AdminAccountOptionDto[] */
  async getAdminOptions() {
    const { data } = await apiClient.get('/api/admin/activity-logs/admins');
    return Array.isArray(data) ? data : [];
  },

  /** GET /api/admin/activity-logs/{id} -> AdminActivityLogDto */
  async getActivityById(id) {
    const { data } = await apiClient.get(`/api/admin/activity-logs/${id}`);
    return data;
  },
};

export default adminActivityService;
