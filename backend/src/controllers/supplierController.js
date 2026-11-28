import * as svc from '../services/supplierService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const items = await svc.listSuppliers(req.user.businessId);
  res.json({ success: true, items });
});

export const get = asyncHandler(async (req, res) => {
  const s = await svc.getSupplier(req.user.businessId, req.params.id);
  res.json({ success: true, supplier: s });
});

export const create = asyncHandler(async (req, res) => {
  const s = await svc.createSupplier(req.user.businessId, req.body);
  res.status(201).json({ success: true, supplier: s });
});

export const update = asyncHandler(async (req, res) => {
  const s = await svc.updateSupplier(req.user.businessId, req.params.id, req.body);
  res.json({ success: true, supplier: s });
});

export const remove = asyncHandler(async (req, res) => {
  const r = await svc.deleteSupplier(req.user.businessId, req.params.id);
  res.json({ success: true, ...r });
});