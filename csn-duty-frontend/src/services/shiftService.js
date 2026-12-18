import apiClient from './apiClient';

/**
 * ShiftController endpoints (/api/shifts)
 */
const shiftService = {
  /** GET /api/shifts -> Shifts[] */
  async getAllShifts() {
    const { data } = await apiClient.get('/api/shifts');
    return data;
  },

  /** GET /api/shifts/active -> Shifts[] */
  async getActiveShifts() {
    const { data } = await apiClient.get('/api/shifts/active');
    return data;
  },

  /** GET /api/shifts/{id} -> Shifts */
  async getShiftById(id) {
    const { data } = await apiClient.get(`/api/shifts/${id}`);
    return data;
  },

  /** POST /api/shifts -> Shifts */
  async createShift(shiftPayload) {
    const { data } = await apiClient.post('/api/shifts', shiftPayload);
    return data;
  },

  /** PUT /api/shifts/{id} -> Shifts */
  async updateShift(id, shiftPayload) {
    const { data } = await apiClient.put(`/api/shifts/${id}`, shiftPayload);
    return data;
  },

  /** DELETE /api/shifts/{id} -> { deleted, deactivated, message, shift } */
  async deleteShift(id) {
    const { data } = await apiClient.delete(`/api/shifts/${id}`);
    return data;
  },
};

export default shiftService;
