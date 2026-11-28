import { api } from './api.js';

export const saleApi = {
  create: (data) => api.post('/sales', data).then((r) => r.data),
  list: (params) => api.get('/sales', { params }).then((r) => r.data),
  get: (id) => api.get(`/sales/${id}`).then((r) => r.data),
  void: (id, reason) => api.post(`/sales/${id}/void`, { reason }).then((r) => r.data),
};

export const cashRegisterApi = {
  getOpen: () => api.get('/cash-register/open').then((r) => r.data),
  open: (openingCash) => api.post('/cash-register/open', { openingCash }).then((r) => r.data),
  close: (id, actualCash, notes) =>
    api.post(`/cash-register/${id}/close`, { actualCash, notes }).then((r) => r.data),
  sessions: (params) => api.get('/cash-register/sessions', { params }).then((r) => r.data),
};