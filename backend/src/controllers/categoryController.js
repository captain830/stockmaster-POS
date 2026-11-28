import * as svc from '../services/categoryService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const items = await svc.listCategories(req.user.businessId);
  res.json({ success: true, items });
});

export const create = asyncHandler(async (req, res) => {
  const cat = await svc.createCategory(req.user.businessId, req.body);
  res.status(201).json({ success: true, category: cat });
});

export const update = asyncHandler(async (req, res) => {
  const cat = await svc.updateCategory(req.user.businessId, req.params.id, req.body);
  res.json({ success: true, category: cat });
});

export const remove = asyncHandler(async (req, res) => {
  const r = await svc.deleteCategory(req.user.businessId, req.params.id);
  res.json({ success: true, ...r });
});