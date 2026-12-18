import apiClient from './apiClient';

const officerDashboardService = {
  /** GET /api/officer/dashboard -> OfficerDashboardResponse */
  async getDashboard() {
    const { data } = await apiClient.get('/api/officer/dashboard');
    return data;
  },

  /** GET /api/officer/today-duties -> OfficerDutyCardDto[] */
  async getTodayDuties() {
    const { data } = await apiClient.get('/api/officer/today-duties');
    return Array.isArray(data) ? data : [];
  },

  /** GET /api/officer/upcoming-duties -> OfficerDutyCardDto[] */
  async getUpcomingDuties() {
    const { data } = await apiClient.get('/api/officer/upcoming-duties');
    return Array.isArray(data) ? data : [];
  },

  /** GET /api/officer/duties/{dutyId}/team?dutyDate=YYYY-MM-DD -> OfficerTeamMemberDto[] */
  async getDutyTeam(dutyId, dutyDate) {
    const { data } = await apiClient.get(`/api/officer/duties/${dutyId}/team`, {
      params: dutyDate ? { dutyDate } : undefined,
    });
    return Array.isArray(data) ? data : [];
  },
};

export default officerDashboardService;
