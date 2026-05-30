import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

API.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401 && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────
export const authApi = {
  register: (name: string, email: string, password: string) =>
    API.post('/auth/register', { name, email, password }),
  login: (email: string, password: string) =>
    API.post('/auth/login', { email, password }),
  logout: () => API.post('/auth/logout'),
  me: () => API.get('/auth/me'),
};

// ── SMTP Config ───────────────────────────────────────
export const configApi = {
  getAll: () => API.get('/config/smtp'),
  create: (data: object) => API.post('/config/smtp', data),
  update: (id: string, data: object) => API.put(`/config/smtp/${id}`, data),
  delete: (id: string) => API.delete(`/config/smtp/${id}`),
  test: (id: string) => API.post(`/config/smtp/${id}/test`),
  setDefault: (id: string) => API.post(`/config/smtp/${id}/set-default`),
};

// ── Send ──────────────────────────────────────────────
export const sendApi = {
  send: (data: object) => API.post('/send', data),
  preview: (data: object) => API.post('/send/preview', data),
  getStatus: () => API.get('/send/status'),
  pause: () => API.post('/send/pause'),
  resume: () => API.post('/send/resume'),
  cancel: () => API.post('/send/cancel'),
};

// ── Dashboard ─────────────────────────────────────────
export const dashboardApi = {
  pollStatus: () => API.get('/dashboard/poll-status'),
  getStats: () => API.get('/dashboard/stats'),
  getScheduledJobs: () => API.get('/dashboard/scheduled-jobs'),
};

// ── Reports ───────────────────────────────────────────
export const reportApi = {
  getLogs: (params?: object) => API.get('/report', { params }),
  exportCsv: () => API.get('/report/export/csv', { responseType: 'blob' }),
  exportJson: () => API.get('/report/export/json', { responseType: 'blob' }),
  clearLogs: () => API.delete('/report/clear'),
};

// ── Schedule ──────────────────────────────────────────
export const scheduleApi = {
  getJobs: () => API.get('/schedule/jobs'),
  cancelJob: (id: string) => API.delete(`/schedule/jobs/${id}`),
};

export default API;
