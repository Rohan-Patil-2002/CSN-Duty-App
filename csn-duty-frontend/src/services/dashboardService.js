import apiClient from './apiClient';

/**
 * DashboardController endpoints (/api/dashboard)
 */
const dashboardService = {
  /** GET /api/dashboard -> DashboardResponse */
  async getDashboardStats() {
    const { data } = await apiClient.get('/api/dashboard');
    return data;
  },

  /** GET /api/dashboard/counts?date=YYYY-MM-DD -> { totalOfficers, totalDuties, assignedToday, onDutyToday, offToday } */
  async getCountsByDate(date) {
    const { data } = await apiClient.get('/api/dashboard/counts', {
      params: { date },
    });
    return data;
  },
};

export default dashboardService;
