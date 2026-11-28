import * as svc from '../services/customerService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const data = await svc.listCustomers(req.user.businessId, req.query);
  res.json({ success: true, ...data });
});

export const get = asyncHandler(async (req, res) => {
  const customer = await svc.getCustomer(req.user.businessId, req.params.id);
  res.json({ success: true, customer });
});

export const create = asyncHandler(async (req, res) => {
  const customer = await svc.createCustomer(req.user.businessId, req.body);
  res.status(201).json({ success: true, customer });
});

export const update = asyncHandler(async (req, res) => {
  const customer = await svc.updateCustomer(req.user.businessId, req.params.id, req.body);
  res.json({ success: true, customer });
});

export const remove = asyncHandler(async (req, res) => {
  const r = await svc.deleteCustomer(req.user.businessId, req.params.id);
  res.json({ success: true, ...r });
});