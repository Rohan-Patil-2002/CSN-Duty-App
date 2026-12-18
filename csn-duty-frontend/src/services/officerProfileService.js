import apiClient from './apiClient';

const officerProfileService = {
  /** GET /api/officer/profile -> OfficerProfileDto */
  async getProfile() {
    const { data } = await apiClient.get('/api/officer/profile');
    return data;
  },

  /** PUT /api/officer/profile -> OfficerProfileDto */
  async updateProfile({ mobileNo, email }) {
    const { data } = await apiClient.put('/api/officer/profile', {
      mobileNo,
      email,
    });
    return data;
  },

  /** PUT /api/officer/profile/change-password -> { message } */
  async changePassword({ currentPassword, newPassword, confirmPassword }) {
    const { data } = await apiClient.put('/api/officer/profile/change-password', {
      currentPassword,
      newPassword,
      confirmPassword,
    });
    return data;
  },
};

export default officerProfileService;
