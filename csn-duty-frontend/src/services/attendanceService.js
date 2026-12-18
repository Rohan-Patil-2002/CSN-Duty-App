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

/**
 * AttendanceController endpoints (/api/attendance)
 */
const attendanceService = {
  /** GET /api/attendance/today/{userId} -> Attendance | null */
  async getTodayAttendance(userId) {
    const { data } = await apiClient.get(`/api/attendance/today/${userId}`);
    return data;
  },

  /** POST /api/attendance/check-in/{userId} -> Attendance */
  async checkIn(userId) {
    const { data } = await apiClient.post(`/api/attendance/check-in/${userId}`);
    return data;
  },

  /** POST /api/attendance/check-out/{userId} -> Attendance */
  async checkOut(userId) {
    const { data } = await apiClient.post(`/api/attendance/check-out/${userId}`);
    return data;
  },

  // --- Officer Self-Service Attendance (/api/officer/attendance) ---

  /** GET /api/officer/attendance/today -> OfficerAttendanceDutyDto[] */
  async getOfficerTodayAttendance() {
    const { data } = await apiClient.get('/api/officer/attendance/today');
    return Array.isArray(data) ? data : [];
  },

  /** POST /api/officer/attendance/mark-present -> OfficerAttendanceDutyDto */
  async markPresent(assignmentId) {
    const { data } = await apiClient.post('/api/officer/attendance/mark-present', {
      assignmentId,
    });
    return data;
  },

  /** GET /api/attendance/monthly -> MonthlyAttendancePageResponse */
  async getMonthlyAttendance(params = {}) {
    const { data } = await apiClient.get('/api/attendance/monthly', {
      params: buildCleanParams(params),
    });
    return data;
  },

  /** GET /api/attendance/officer/{officerId}?month=&year= -> OfficerMonthlyAttendanceDto */
  async getOfficerMonthlyAttendance(officerId, month, year) {
    const { data } = await apiClient.get(`/api/attendance/officer/${officerId}`, {
      params: { month, year },
    });
    return data;
  },

  /** GET /api/attendance/summary -> AttendanceSummaryResponse */
  async getSummary(params = {}) {
    const { data } = await apiClient.get('/api/attendance/summary', {
      params: buildCleanParams(params),
    });
    return data;
  },

  /** GET /api/attendance/filters -> { units: string[], ranks: string[] } */
  async getFilterOptions() {
    const { data } = await apiClient.get('/api/attendance/filters');
    return data;
  },

  /** GET /api/attendance/export -> Blob + filename */
  async exportMonthlyCsv(params = {}) {
    try {
      const response = await apiClient.get('/api/attendance/export', {
        params: buildCleanParams(params),
        responseType: 'blob',
      });

      const disposition = response.headers?.['content-disposition'] || '';
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      const filename = match?.[1] || `Attendance_${params.month}_${params.year}.csv`;

      return { blob: response.data, filename };
    } catch (err) {
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.message) {
            throw new Error(parsed.message);
          }
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message && !parseErr.message.startsWith('Unexpected')) {
            throw parseErr;
          }
        }
      }
      throw err;
    }
  },
};

export default attendanceService;
