import axios from 'axios';

const SESSION_ERROR_CODES = new Set([
  'AUTH_REQUIRED',
  'SESSION_EXPIRED',
  'SESSION_INVALID',
  'SESSION_INVALIDATED',
  'SESSION_IDLE_TIMEOUT',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_INACTIVE',
]);

function getCookie(name) {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCookie('ssjp_csrf');
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code || null;
    const message = error.response?.data?.message || error.message || 'Request failed';

    if (SESSION_ERROR_CODES.has(code) || (status === 401 && !code)) {
      window.dispatchEvent(new CustomEvent('auth:session-ended', { detail: { code, message } }));
    }

    return Promise.reject({
      status,
      code,
      message,
      errors: error.response?.data?.errors || null,
      raw: error,
    });
  }
);

export default api;
