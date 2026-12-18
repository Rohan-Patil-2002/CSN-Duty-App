/**
 * Extracts a human-readable error message from an Axios error or backend response.
 */
export function extractErrorMessage(error, fallback = 'An unexpected error occurred.') {
  if (!error) return fallback;

  if (typeof error === 'string') return error;

  const responseData = error?.response?.data;
  if (typeof responseData === 'string' && responseData.trim()) {
    return responseData;
  }
  if (responseData && typeof responseData === 'object') {
    if (responseData.message) return responseData.message;
    if (responseData.error) return responseData.error;
  }

  if (error.message === 'Network Error') {
    return 'Unable to connect to the server. Please verify the Spring Boot backend is running.';
  }

  return error.message || fallback;
}
