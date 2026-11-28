import * as svc from '../services/reportService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await svc.getSalesSummary(req.user.businessId, req.query);
  res.json({ success: true, data });
});

export const dailyChart = asyncHandler(async (req, res) => {
  const data = await svc.getDailySalesChart(req.user.businessId, req.query);
  res.json({ success: true, data });
});

export const byCategory = asyncHandler(async (req, res) => {
  const data = await svc.getSalesByCategory(req.user.businessId, req.query);
  res.json({ success: true, data });
});

export const topProducts = asyncHandler(async (req, res) => {
  const data = await svc.getTopProducts(req.user.businessId, req.query);
  res.json({ success: true, data });
});

export const payments = asyncHandler(async (req, res) => {
  const data = await svc.getPaymentBreakdown(req.user.businessId, req.query);
  res.json({ success: true, data });
});

export const inventoryValuation = asyncHandler(async (req, res) => {
  const data = await svc.getInventoryValuation(req.user.businessId);
  res.json({ success: true, data });
});

export const byCashier = asyncHandler(async (req, res) => {
  const data = await svc.getSalesByCashier(req.user.businessId, req.query);
  res.json({ success: true, data });
});