import apiClient from './apiClient';

/**
 * UserController (/api/auth) & DeletedUserContoller (/api/admin) endpoints
 */
const officerService = {
  /** GET /api/auth/all -> User[] */
  async getAllOfficers() {
    const { data } = await apiClient.get('/api/auth/all');
    return data;
  },

  /** GET /api/auth/search?keyword=... -> User[] */
  async searchOfficers(keyword) {
    const { data } = await apiClient.get('/api/auth/search', {
      params: { keyword },
    });
    return data;
  },

  /** GET /api/auth/badge/{badgeNo} -> User | null */
  async getByBadgeNo(badgeNo) {
    const { data } = await apiClient.get(`/api/auth/badge/${encodeURIComponent(badgeNo)}`);
    return data;
  },

  /** POST /api/auth/filter -> UserResponse[] */
  async filterOfficers(rank, zone) {
    const { data } = await apiClient.post('/api/auth/filter', {
      rank: rank || 'ALL',
      zone: zone || 'ALL',
    });
    return data;
  },

  /** GET /api/auth/zone/{zone} -> ZoneCountResponse */
  async getZoneCount(zone) {
    const { data } = await apiClient.get(`/api/auth/zone/${encodeURIComponent(zone)}`);
    return data;
  },

  /** GET /api/auth/profile/{userId} -> ProfileResponse */
  async getProfile(userId) {
    const { data } = await apiClient.get(`/api/auth/profile/${userId}`);
    return data;
  },

  /** PUT /api/auth/update_profile/{userId} -> String */
  async updateProfile(userId, profileUpdateRequest) {
    const { data } = await apiClient.put(`/api/auth/update_profile/${userId}`, profileUpdateRequest);
    return data;
  },

  /** PUT /api/auth/{userId} -> String */
  async updateOfficer(userId, userPayload) {
    const { data } = await apiClient.put(`/api/auth/${userId}`, userPayload);
    return data;
  },

  /** GET /api/auth/available?dutyDate=YYYY-MM-DD -> AvailableUserResponse[] */
  async getAvailableOfficers(dutyDate) {
    const { data } = await apiClient.get('/api/auth/available', {
      params: { dutyDate },
    });
    return data;
  },

  /** GET /api/auth/available/office?officeId=...&dutyDate=YYYY-MM-DD -> AvailableUserResponse[] */
  async getAvailableOfficersByOffice(officeId, dutyDate) {
    const { data } = await apiClient.get('/api/auth/available/office', {
      params: { officeId, dutyDate },
    });
    return data;
  },

  /** DELETE /api/admin/delete/otp?mobileNo=...&otp=... -> String */
  async deleteOfficerWithOtp(mobileNo, otp) {
    const { data } = await apiClient.delete('/api/admin/delete/otp', {
      params: { mobileNo, otp },
    });
    return data;
  },

  /** POST /api/admin/restore/{id} -> String */
  async restoreOfficer(deletedUserId) {
    const { data } = await apiClient.post(`/api/admin/restore/${deletedUserId}`);
    return data;
  },

  // --- Admin Officer Management (/api/admin/officers) ---

  /**
   * GET /api/admin/officers -> OfficerPageResponse
   * Supports search, departmentId, dutyId, officeId, roleId, shiftId,
   * assignmentStatus (ALL|FIXED|UNFIXED), page, size, sortBy, sortDirection
   */
  async getAdminOfficers(params = {}) {
    const cleanParams = {};
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        cleanParams[key] = val;
      }
    });
    const { data } = await apiClient.get('/api/admin/officers', { params: cleanParams });
    return data;
  },

  /** GET /api/admin/officers/{userId} -> User */
  async getAdminOfficerById(userId) {
    const { data } = await apiClient.get(`/api/admin/officers/${userId}`);
    return data;
  },

  /** POST /api/admin/officers -> User */
  async createAdminOfficer(officerRequest) {
    const { data } = await apiClient.post('/api/admin/officers', officerRequest);
    return data;
  },

  /** PUT /api/admin/officers/{userId} -> User */
  async updateAdminOfficer(userId, officerRequest) {
    const { data } = await apiClient.put(`/api/admin/officers/${userId}`, officerRequest);
    return data;
  },

  /** DELETE /api/admin/officers/{userId} -> { message } */
  async deleteAdminOfficer(userId) {
    const { data } = await apiClient.delete(`/api/admin/officers/${userId}`);
    return data;
  },
};

export default officerService;
