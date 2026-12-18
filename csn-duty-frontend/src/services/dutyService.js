import apiClient from './apiClient';

/**
 * DutyController (/api/duties), DutyAssignmentController (/api/duty),
 * and DutyReportController (/api/report_download) endpoints
 */
const dutyService = {
  // --- Duty Definitions (/api/duties) ---

  /** GET /api/duties -> Duties[] */
  async getAllDuties() {
    const { data } = await apiClient.get('/api/duties');
    return data;
  },

  /** GET /api/duties/title/{title} -> Duties */
  async getDutyByTitle(title) {
    const { data } = await apiClient.get(`/api/duties/title/${encodeURIComponent(title)}`);
    return data;
  },

  /** POST /api/duties -> Duties */
  async createDuty(dutyPayload) {
    const { data } = await apiClient.post('/api/duties', dutyPayload);
    return data;
  },

  /** PUT /api/duties/{id} -> Duties */
  async updateDuty(id, dutyPayload) {
    const { data } = await apiClient.put(`/api/duties/${id}`, dutyPayload);
    return data;
  },

  /** DELETE /api/duties/{id} -> String */
  async deleteDuty(id) {
    const { data } = await apiClient.delete(`/api/duties/${id}`);
    return data;
  },

  // --- Duty Assignments (/api/duty) ---

  /** POST /api/duty/auto-assign -> String */
  async autoAssignDuty() {
    const { data } = await apiClient.post('/api/duty/auto-assign');
    return data;
  },

  /** POST /api/duty/assign -> String (AssignDutyRequest) */
  async assignDuty(assignDutyRequest) {
    const { data } = await apiClient.post('/api/duty/assign', assignDutyRequest);
    return data;
  },

  /** POST /api/duty/manual-assign -> String (ManualAssignRequest) */
  async manualAssignDuty(manualAssignRequest) {
    const { data } = await apiClient.post('/api/duty/manual-assign', manualAssignRequest);
    return data;
  },

  /** POST /api/duty/display-manual-assign -> DutyAssignmentResponse[] */
  async displayManualAssignments(manualAssignRequest) {
    const { data } = await apiClient.post('/api/duty/display-manual-assign', manualAssignRequest);
    return data;
  },

  /** POST /api/duty/assigned/filter -> AssignedUserResponse[] */
  async filterAssignedUsers(officeName, dutyType) {
    const { data } = await apiClient.post('/api/duty/assigned/filter', {
      officeName: officeName || 'ALL',
      dutyType: dutyType || 'ALL',
    });
    return data;
  },

  /** GET /api/duty/officers-off?date=YYYY-MM-DD -> User[] */
  async getOfficersOff(date) {
    const { data } = await apiClient.get('/api/duty/officers-off', {
      params: { date },
    });
    return data;
  },

  /** GET /api/duty/off-count?date=YYYY-MM-DD -> number */
  async getOffCount(date) {
    const { data } = await apiClient.get('/api/duty/off-count', {
      params: { date },
    });
    return data;
  },

  /** GET /api/duty/my/{userId} -> MyDutyResponse[] */
  async getMyDuties(userId) {
    const { data } = await apiClient.get(`/api/duty/my/${userId}`);
    return data;
  },

  /** GET /api/duty/today/{userId} -> MyDutyResponse[] */
  async getTodayDuty(userId) {
    const { data } = await apiClient.get(`/api/duty/today/${userId}`);
    return data;
  },

  /** GET /api/report_download -> Blob (.xlsx) */
  async downloadDutyReport() {
    const response = await apiClient.get('/api/report_download', {
      responseType: 'blob',
    });
    return response;
  },

  // --- Duty Management Module (Enhanced Endpoints) ---

  /** GET /api/duties/manage -> DutyManagementPageResponse */
  async getManagedDuties(params = {}) {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await apiClient.get('/api/duties/manage', { params: cleaned });
    return data;
  },

  /** GET /api/duties/{id} -> DutySummaryDto */
  async getDutyById(id) {
    const { data } = await apiClient.get(`/api/duties/${id}`);
    return data;
  },

  /** POST /api/duties/manage -> DutySummaryDto */
  async createManagedDuty(dutyRequest) {
    const { data } = await apiClient.post('/api/duties/manage', dutyRequest);
    return data;
  },

  /** PUT /api/duties/manage/{id} -> DutySummaryDto */
  async updateManagedDuty(id, dutyRequest) {
    const { data } = await apiClient.put(`/api/duties/manage/${id}`, dutyRequest);
    return data;
  },

  /** GET /api/duties/metadata/zones-units -> { zones: string[], units: string[] } */
  async getDutyZonesAndUnits() {
    const { data } = await apiClient.get('/api/duties/metadata/zones-units');
    return data;
  },

  /** GET /api/duty/assignments/duty/{dutyId} -> DutyAssignmentDetailDto[] */
  async getDutyAssignments(dutyId, dutyDate) {
    const { data } = await apiClient.get(`/api/duty/assignments/duty/${dutyId}`, {
      params: dutyDate ? { dutyDate } : {},
    });
    return data;
  },

  /** DELETE /api/duty/assignments/{assignmentId} -> { message } */
  async removeAssignment(assignmentId) {
    const { data } = await apiClient.delete(`/api/duty/assignments/${assignmentId}`);
    return data;
  },

  /** GET /api/duty/manual-assign/eligible-officers -> EligibleOfficerDto[] */
  async getEligibleOfficers(params = {}) {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await apiClient.get('/api/duty/manual-assign/eligible-officers', {
      params: cleaned,
    });
    return data;
  },

  /** POST /api/duty/manual-assign/execute -> { message, assignedCount, dutyId } */
  async executeManualAssign(payload) {
    const { data } = await apiClient.post('/api/duty/manual-assign/execute', payload);
    return data;
  },

  /** POST /api/duty/auto-assign/preview -> AutoAssignPreviewResponse */
  async previewAutoAssign(payload) {
    const { data } = await apiClient.post('/api/duty/auto-assign/preview', payload);
    return data;
  },

  /** POST /api/duty/auto-assign/confirm -> { message, assignedCount } */
  async confirmAutoAssign(assignments) {
    const { data } = await apiClient.post('/api/duty/auto-assign/confirm', { assignments });
    return data;
  },

  /** GET /api/duties/export/summary -> { totalAssignments, totalDuties, startDate, endDate, message } */
  async getExportSummary(params = {}) {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await apiClient.get('/api/duties/export/summary', { params: cleaned });
    return data;
  },

  /** GET /api/duties/export/csv -> Blob (CSV) */
  async exportDutiesCsv(params = {}) {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const response = await apiClient.get('/api/duties/export/csv', {
      params: cleaned,
      responseType: 'blob',
    });
    return response;
  },
};

export default dutyService;
