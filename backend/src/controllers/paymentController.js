import * as svc from '../services/paymentService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const list = asyncHandler(async (req, res) => {
  const data = await svc.listPayments(req.user.businessId, req.query);
  res.json({ success: true, ...data });
});

export const get = asyncHandler(async (req, res) => {
  const payment = await svc.getPayment(req.user.businessId, req.params.id);
  res.json({ success: true, payment });
});