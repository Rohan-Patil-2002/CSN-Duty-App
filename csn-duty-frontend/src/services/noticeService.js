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

const noticeService = {
  /** Admin: GET /api/notices -> NoticeDto[] */
  async getAdminNotices(params = {}) {
    const { data } = await apiClient.get('/api/notices', {
      params: buildCleanParams(params),
    });
    return Array.isArray(data) ? data : [];
  },

  /** Officer & Admin: GET /api/notices/published -> NoticeDto[] */
  async getPublishedNotices(params = {}) {
    const { data } = await apiClient.get('/api/notices/published', {
      params: buildCleanParams(params),
    });
    return Array.isArray(data) ? data : [];
  },

  /** GET /api/notices/{id} -> NoticeDto */
  async getNoticeById(id) {
    const { data } = await apiClient.get(`/api/notices/${id}`);
    return data;
  },

  /** Admin: POST /api/notices -> NoticeDto */
  async createNotice(payload) {
    const { data } = await apiClient.post('/api/notices', payload);
    window.dispatchEvent(new CustomEvent('csn:notices-updated'));
    return data;
  },

  /** Admin: PUT /api/notices/{id} -> NoticeDto */
  async updateNotice(id, payload) {
    const { data } = await apiClient.put(`/api/notices/${id}`, payload);
    window.dispatchEvent(new CustomEvent('csn:notices-updated'));
    return data;
  },

  /** Admin: DELETE /api/notices/{id} -> { message } */
  async deleteNotice(id) {
    const { data } = await apiClient.delete(`/api/notices/${id}`);
    window.dispatchEvent(new CustomEvent('csn:notices-updated'));
    return data;
  },
};

export default noticeService;
