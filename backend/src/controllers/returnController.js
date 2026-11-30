import * as svc from '../services/returnService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const data = await svc.listReturns(req.user.businessId, req.query);
  res.json({ success: true, ...data });
});

export const getOne = asyncHandler(async (req, res) => {
  const ret = await svc.getReturn(req.user.businessId, req.params.id);
  res.json({ success: true, return: ret });
});

export const create = asyncHandler(async (req, res) => {
  const ret = await svc.createReturn(
    req.user.businessId, req.user.branchId, req.user.id, req.body
  );
  res.status(201).json({ success: true, return: ret });
});

export const searchSales = asyncHandler(async (req, res) => {
  const items = await svc.getSalesForReturn(req.user.businessId, req.query.search);
  res.json({ success: true, items });
});