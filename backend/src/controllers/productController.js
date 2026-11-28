import * as svc from '../services/productService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const data = await svc.listProducts(req.user.businessId, req.user.branchId, req.query);
  res.json({ success: true, ...data });
});

export const get = asyncHandler(async (req, res) => {
  const product = await svc.getProduct(req.user.businessId, req.params.id);
  res.json({ success: true, product });
});

export const create = asyncHandler(async (req, res) => {
  const product = await svc.createProduct(
    req.user.businessId, req.user.branchId, req.user.id, req.body,
  );
  res.status(201).json({ success: true, product });
});

export const update = asyncHandler(async (req, res) => {
  const product = await svc.updateProduct(req.user.businessId, req.params.id, req.body);
  res.json({ success: true, product });
});

export const remove = asyncHandler(async (req, res) => {
  const r = await svc.deleteProduct(req.user.businessId, req.params.id);
  res.json({ success: true, ...r });
});

export const adjust = asyncHandler(async (req, res) => {
  const r = await svc.adjustStock(
    req.user.businessId, req.user.branchId, req.user.id, req.body,
  );
  res.json({ success: true, ...r });
});

export const movements = asyncHandler(async (req, res) => {
  const data = await svc.getStockMovements(req.user.businessId, req.query);
  res.json({ success: true, ...data });
});