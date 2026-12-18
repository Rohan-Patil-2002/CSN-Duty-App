import axios from 'axios';

const useDevProxy = import.meta.env.VITE_USE_DEV_PROXY === 'true';
const baseURL = useDevProxy ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: ensure CSRF cookie is present before state-changing calls
apiClient.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toUpperCase();
  const isStateChanging = method === 'POST' || method === 'PUT' || method === 'DELETE' || method === 'PATCH';
  const url = config.url || '';
  const isCsrfExempt =
    url.includes('/api/auth/csrf') ||
    url.includes('/api/auth/login') ||
    url.includes('/api/auth/admin-login') ||
    url.includes('/api/auth/send-otp') ||
    url.includes('/api/auth/login/otp') ||
    url.includes('/api/auth/register');

  if (isStateChanging && !isCsrfExempt && typeof document !== 'undefined' && !document.cookie.includes('XSRF-TOKEN=')) {
    await apiClient.get('/api/auth/csrf');
  }
  return config;
});

// Response interceptor: handle 401 Unauthorized and 403 Forbidden
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/api/auth/login') ||
      requestUrl.includes('/api/auth/admin-login') ||
      requestUrl.includes('/api/auth/login/otp') ||
      requestUrl.includes('/api/auth/me');

    if (status === 401 && !isAuthEndpoint) {
      window.dispatchEvent(new CustomEvent('csn:unauthorized'));
    } else if (status === 403) {
      window.dispatchEvent(new CustomEvent('csn:forbidden'));
    }

    return Promise.reject(error);
  }
);

export default apiClient;
