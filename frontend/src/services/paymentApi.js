import { api } from './api.js';

export const paymentApi = {
  list: (params) => api.get('/payments', { params }).then((r) => r.data),
  get: (id) => api.get(`/payments/${id}`).then((r) => r.data),
};