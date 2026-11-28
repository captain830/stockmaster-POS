import * as svc from '../services/dashboardService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const stats = asyncHandler(async (req, res) => {
  const data = await svc.getDashboardStats(req.user.businessId, req.user.branchId);
  res.json({ success: true, ...data });
});