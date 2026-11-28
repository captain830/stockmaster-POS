import { api } from './api.js';

export const reportApi = {
  summary: (params) => api.get('/reports/summary', { params }).then((r) => r.data),
  dailyChart: (params) => api.get('/reports/daily-chart', { params }).then((r) => r.data),
  byCategory: (params) => api.get('/reports/by-category', { params }).then((r) => r.data),
  topProducts: (params) => api.get('/reports/top-products', { params }).then((r) => r.data),
  payments: (params) => api.get('/reports/payments', { params }).then((r) => r.data),
  inventoryValuation: () => api.get('/reports/inventory-valuation').then((r) => r.data),
  byCashier: (params) => api.get('/reports/by-cashier', { params }).then((r) => r.data),
};