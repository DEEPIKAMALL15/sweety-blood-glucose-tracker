import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'sweety_token';
export const USER_STORAGE_KEY = 'sweety_user';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials).then((r) => r.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const reportsApi = {
  getReports: (date) =>
    api.get('/reports', { params: date ? { date } : undefined }).then((r) => r.data),
};

export const readingsApi = {
  getReadings: (params) => api.get('/readings', { params }).then((r) => r.data),
  createReading: (payload) => api.post('/readings', payload).then((r) => r.data),
  updateReading: (id, payload) =>
    api.put(`/readings/${id}`, payload).then((r) => r.data),
  deleteReading: (id) => api.delete(`/readings/${id}`).then((r) => r.data),
};

export default api;
