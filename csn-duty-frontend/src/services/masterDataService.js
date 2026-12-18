import apiClient from './apiClient';

/**
 * OfficeController (/api/offices), DepartmentController (/api/departments),
 * RoleController (/api/roles), NoticeController (/api/notices)
 */
const masterDataService = {
  // --- Offices ---
  async getAllOffices() {
    const { data } = await apiClient.get('/api/offices');
    return data;
  },
  async searchOffices(officeName) {
    const { data } = await apiClient.get('/api/offices/search', {
      params: { officeName },
    });
    return data;
  },
  async createOffice(officePayload) {
    const { data } = await apiClient.post('/api/offices', officePayload);
    return data;
  },
  async updateOffice(id, officePayload) {
    const { data } = await apiClient.put(`/api/offices/${id}`, officePayload);
    return data;
  },
  async deleteOffice(id) {
    const { data } = await apiClient.delete(`/api/offices/${id}`);
    return data;
  },

  // --- Departments ---
  async getAllDepartments() {
    const { data } = await apiClient.get('/api/departments');
    return data;
  },
  async createDepartment(deptPayload) {
    const { data } = await apiClient.post('/api/departments', deptPayload);
    return data;
  },

  // --- Roles ---
  async getAllRoles() {
    const { data } = await apiClient.get('/api/roles');
    return data;
  },
  async createRole(rolePayload) {
    const { data } = await apiClient.post('/api/roles', rolePayload);
    return data;
  },

  // --- Notices ---
  async getNotices(zone) {
    const { data } = await apiClient.get('/api/notices', {
      params: { zone },
    });
    return data;
  },
  async sendNotice(noticeDto) {
    const { data } = await apiClient.post('/api/notices/send', noticeDto);
    return data;
  },
};

export default masterDataService;
