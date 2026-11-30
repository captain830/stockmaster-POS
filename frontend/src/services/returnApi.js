import { api } from './api.js';

export const returnApi = {
  list: (params) => api.get('/returns', { params }).then((r) => r.data),
  get: (id) => api.get(`/returns/${id}`).then((r) => r.data),
  create: (data) => api.post('/returns', data).then((r) => r.data),
  searchSales: (search) => api.get('/returns/search-sales', { params: { search } }).then((r) => r.data),
};