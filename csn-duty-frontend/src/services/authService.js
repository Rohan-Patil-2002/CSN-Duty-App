import apiClient from './apiClient';

/**
 * AuthController endpoints (/api/auth)
 */
const authService = {
  /**
   * Officer login with mobileNo and password.
   * POST /api/auth/login -> sets HttpOnly JWT cookie and returns User entity
   */
  async loginOfficer(mobileNo, password) {
    const { data } = await apiClient.post('/api/auth/login', { mobileNo, password });
    return data;
  },

  /**
   * Admin login with mobileNo and password.
   * Backend verifies role strictly from database, not from request roleId.
   * POST /api/auth/admin-login -> sets HttpOnly JWT cookie and returns User entity
   */
  async loginAdmin(roleId, mobileNo, password) {
    const { data } = await apiClient.post('/api/auth/admin-login', {
      roleId: Number(roleId),
      mobileNo,
      password,
    });
    return data;
  },

  /**
   * Send OTP to mobile number.
   * POST /api/auth/send-otp -> { message }
   */
  async sendOtp(mobileNo) {
    const { data } = await apiClient.post('/api/auth/send-otp', { mobileNo });
    return data;
  },

  /**
   * Verify mobile OTP and login.
   * POST /api/auth/login/otp -> sets HttpOnly JWT cookie and returns User entity
   */
  async loginWithOtp(mobileNo, otp) {
    const { data } = await apiClient.post('/api/auth/login/otp', { mobileNo, otp });
    return data;
  },

  /**
   * Restore authenticated user from server-side HttpOnly JWT cookie.
   * GET /api/auth/me -> returns User entity
   */
  async getCurrentUser() {
    const { data } = await apiClient.get('/api/auth/me');
    return data;
  },

  /**
   * Ensure XSRF-TOKEN cookie is issued for subsequent state-changing requests.
   * GET /api/auth/csrf
   */
  async ensureCsrf() {
    await apiClient.get('/api/auth/csrf');
  },

  /**
   * Register a new officer (backend always assigns Officer role).
   * POST /api/auth/register -> { message }
   */
  async register(registerRequest) {
    const { data } = await apiClient.post('/api/auth/register', registerRequest);
    return data;
  },

  /**
   * Logout: revokes JWT persistently on backend and clears HttpOnly cookie.
   * POST /api/auth/logout
   */
  async logout(username) {
    await this.ensureCsrf();
    const { data } = await apiClient.post('/api/auth/logout', null, {
      params: username ? { username } : undefined,
    });
    return data;
  },

  /**
   * Change user password.
   * POST /api/auth/change-password -> { message }
   */
  async changePassword(userId, newPassword, confirmPassword) {
    await this.ensureCsrf();
    const { data } = await apiClient.post('/api/auth/change-password', {
      userId,
      newPassword,
      confirmPassword,
    });
    return data;
  },
};

export default authService;
