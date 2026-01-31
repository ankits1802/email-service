import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  // Only add token if we're in the browser
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle errors - clear invalid tokens but don't redirect to avoid loops
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle network errors
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      console.error('Network error - API may be unreachable:', error.config?.url);
    }
    
    // If we get a 401 and it's not the auth callback endpoint, the token is invalid
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const isAuthEndpoint = error.config?.url?.includes('/auth/');
      if (!isAuthEndpoint) {
        // Clear the invalid token from localStorage
        // The zustand store will handle the redirect via the dashboard/pages
        localStorage.removeItem('token');
        // Also clear the zustand persisted state
        localStorage.removeItem('auth-storage');
      }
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
  verify: () => api.post('/whatsapp/verify'),
};

// Email API
export const emailAPI = {
  getAll: (params?: any) => api.get('/emails', { params }),
  getById: (id: string) => api.get(`/emails/${id}`),
  getSummary: (id: string) => api.get(`/emails/${id}/summary`),
  generateDraft: (id: string, context?: string) => api.post(`/emails/${id}/draft`, { context }),
  sync: () => api.post('/emails/sync'),
  getStats: () => api.get('/emails/stats/overview'),
  getProcessingStatus: () => api.get('/emails/processing-status'),
};

// Email Accounts API
export const emailAccountAPI = {
  getAll: () => api.get('/email-accounts'),
  getById: (id: string) => api.get(`/email-accounts/${id}`),
  create: (data: any) => api.post('/email-accounts', data),
  update: (id: string, data: any) => api.put(`/email-accounts/${id}`, data),
  delete: (id: string) => api.delete(`/email-accounts/${id}`),
  sync: (id: string) => api.post(`/email-accounts/${id}/sync`),
  getOAuthUrl: (provider: string) => api.get(`/email-accounts/oauth/${provider}`),
  oauthCallback: (provider: string, code: string) => 
    api.post('/email-accounts/oauth/callback', { code, provider }),
  updateSettings: (id: string, settings: any) => 
    api.put(`/email-accounts/${id}/settings`, settings),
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
  getStatus: () => api.get('/telegram/status'),
};

// System API (health endpoint is at root, not under /api)
export const systemAPI = {
  getHealth: () => axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/health`),
  getMetrics: () => api.get('/metrics'),
};

// WhatsApp disconnect
export const whatsappDisconnect = () => api.delete('/whatsapp/config');

// Telegram disconnect  
export const telegramDisconnect = () => api.delete('/telegram');

export const apiClient = api;
