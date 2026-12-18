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

const officerDutyService = {
  /** GET /api/officer/my-duties -> MyDutiesPageResponse */
  async getMyDuties(params = {}) {
    const { data } = await apiClient.get('/api/officer/my-duties', {
      params: buildCleanParams(params),
    });
    return data;
  },

  /** GET /api/officer/my-duties/today -> MyDutyItemDto[] */
  async getTodayDuties() {
    const { data } = await apiClient.get('/api/officer/my-duties/today');
    return Array.isArray(data) ? data : [];
  },

  /** GET /api/officer/my-duties/{assignmentId}/details -> MyDutyItemDto */
  async getAssignmentDetails(assignmentId) {
    const { data } = await apiClient.get(`/api/officer/my-duties/${assignmentId}/details`);
    return data;
  },

  /** GET /api/officer/my-duties/{assignmentId}/team -> MyDutyTeamMemberDto[] */
  async getAssignmentTeam(assignmentId) {
    const { data } = await apiClient.get(`/api/officer/my-duties/${assignmentId}/team`);
    return Array.isArray(data) ? data : [];
  },
};

export default officerDutyService;
