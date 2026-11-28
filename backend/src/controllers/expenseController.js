import * as svc from '../services/expenseService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const data = await svc.listExpenses(req.user.businessId, req.query);
  res.json({ success: true, ...data });
});

export const create = asyncHandler(async (req, res) => {
  const expense = await svc.createExpense(
    req.user.businessId, req.user.branchId, req.user.id, req.body
  );
  res.status(201).json({ success: true, expense });
});

export const remove = asyncHandler(async (req, res) => {
  const r = await svc.deleteExpense(req.user.businessId, req.params.id);
  res.json({ success: true, ...r });
});

export const categories = asyncHandler(async (req, res) => {
  const items = await svc.listCategories(req.user.businessId);
  res.json({ success: true, items });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await svc.createCategory(req.user.businessId, req.body.name);
  res.status(201).json({ success: true, category });
});