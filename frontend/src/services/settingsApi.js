import { api } from './api.js';

export const settingsApi = {
  getBusiness: () => api.get('/settings/business').then((r) => r.data),
  updateBusiness: (data) => api.put('/settings/business', data).then((r) => r.data),
  getUser: () => api.get('/settings/user').then((r) => r.data),
  updateUser: (theme, data) => api.put('/settings/user', { theme, data }).then((r) => r.data),
  changePassword: (data) => api.post('/settings/change-password', data).then((r) => r.data),
  listEmployees: () => api.get('/settings/employees').then((r) => r.data),
  createEmployee: (data) => api.post('/settings/employees', data).then((r) => r.data),
  toggleEmployee: (id) => api.put(`/settings/employees/${id}/toggle`).then((r) => r.data),
};