import { api } from './api.js';

export const purchaseApi = {
  list: (params) => api.get('/purchases', { params }).then((r) => r.data),
  get: (id) => api.get(`/purchases/${id}`).then((r) => r.data),
  create: (data) => api.post('/purchases', data).then((r) => r.data),
  receive: (id) => api.post(`/purchases/${id}/receive`).then((r) => r.data),
};

export const expenseApi = {
  list: (params) => api.get('/expenses', { params }).then((r) => r.data),
  create: (data) => api.post('/expenses', data).then((r) => r.data),
  remove: (id) => api.delete(`/expenses/${id}`).then((r) => r.data),
  categories: () => api.get('/expenses/categories').then((r) => r.data),
  createCategory: (name) => api.post('/expenses/categories', { name }).then((r) => r.data),
};