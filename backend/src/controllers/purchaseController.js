import * as svc from '../services/purchaseService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const data = await svc.listPurchases(req.user.businessId, req.query);
  res.json({ success: true, ...data });
});

export const get = asyncHandler(async (req, res) => {
  const purchase = await svc.getPurchase(req.user.businessId, req.params.id);
  res.json({ success: true, purchase });
});

export const create = asyncHandler(async (req, res) => {
  const purchase = await svc.createPurchase(
    req.user.businessId, req.user.branchId, req.user.id, req.body
  );
  res.status(201).json({ success: true, purchase });
});

export const receive = asyncHandler(async (req, res) => {
  const r = await svc.receiveStock(
    req.user.businessId, req.user.branchId, req.user.id, req.params.id
  );
  res.json({ success: true, ...r });
});