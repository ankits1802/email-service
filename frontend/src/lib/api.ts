import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authAPI = {
  getGoogleAuthUrl: () => api.get('/auth/google'),
  googleCallback: (code: string) => api.post('/auth/google/callback', { code }),
  logout: () => api.post('/auth/logout'),
};

// User API
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: any) => api.put('/users/profile', data),
  getSettings: () => api.get('/users/settings'),
  updateSettings: (data: any) => api.put('/users/settings', data),
  deleteAccount: () => api.delete('/users/account'),
};

// Filter API
export const filterAPI = {
  getAll: () => api.get('/filters'),
  create: (data: any) => api.post('/filters', data),
  update: (id: string, data: any) => api.put(`/filters/${id}`, data),
  delete: (id: string) => api.delete(`/filters/${id}`),
  addWhitelistEmail: (email: string) => api.post('/filters/whitelist/emails', { email }),
  addWhitelistPhrase: (phrase: string) => api.post('/filters/whitelist/phrases', { phrase }),
  addBlacklistEmail: (email: string) => api.post('/filters/blacklist/emails', { email }),
  addBlacklistPhrase: (phrase: string) => api.post('/filters/blacklist/phrases', { phrase }),
};

// WhatsApp API
export const whatsappAPI = {
  getConfig: () => api.get('/whatsapp/config'),
  saveConfig: (data: any) => api.post('/whatsapp/config', data),
  updateConfig: (data: any) => api.put('/whatsapp/config', data),
  sendTest: (message?: string) => api.post('/whatsapp/test', { message }),
  getStatus: () => api.get('/whatsapp/status'),
  pause: (duration?: number) => api.post('/whatsapp/pause', { duration }),
  resume: () => api.post('/whatsapp/resume'),
};

// Email API
export const emailAPI = {
  getAll: (params?: any) => api.get('/emails', { params }),
  getById: (id: string) => api.get(`/emails/${id}`),
  getSummary: (id: string) => api.get(`/emails/${id}/summary`),
  generateDraft: (id: string, context?: string) => api.post(`/emails/${id}/draft`, { context }),
  sync: () => api.post('/emails/sync'),
  getStats: () => api.get('/emails/stats/overview'),
};

// AI Config API
export const aiConfigAPI = {
  get: () => api.get('/ai-config'),
  update: (data: any) => api.put('/ai-config', data),
  getModels: () => api.get('/ai-config/models'),
  test: (testContent: string) => api.post('/ai-config/test', { testContent }),
};

// Notification Preferences API
export const notificationPreferencesAPI = {
  get: () => api.get('/notification-preferences'),
  update: (data: any) => api.put('/notification-preferences', data),
  preview: (template: string) => api.post('/notification-preferences/preview', { template }),
  getTemplateVariables: () => api.get('/notification-preferences/template-variables'),
};

// Telegram API
export const telegramAPI = {
  getConfig: () => api.get('/telegram'),
  createConfig: (data: any) => api.post('/telegram', data),
  updateConfig: (data: any) => api.put('/telegram', data),
  deleteConfig: () => api.delete('/telegram'),
  pause: () => api.post('/telegram/pause'),
  resume: () => api.post('/telegram/resume'),
  test: () => api.post('/telegram/test'),
  getStats: () => api.get('/telegram/stats'),
};

export const apiClient = api;
