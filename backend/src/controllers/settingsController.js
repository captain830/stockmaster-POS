import * as svc from '../services/settingsService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const getBusiness = asyncHandler(async (req, res) => {
  const data = await svc.getBusinessSettings(req.user.businessId);
  res.json({ success: true, ...data });
});

export const updateBusiness = asyncHandler(async (req, res) => {
  const data = await svc.updateBusinessSettings(req.user.businessId, req.body);
  res.json({ success: true, ...data });
});

export const getUser = asyncHandler(async (req, res) => {
  const data = await svc.getUserSettings(req.user.id);
  res.json({ success: true, ...data });
});

export const updateUser = asyncHandler(async (req, res) => {
  const data = await svc.updateUserSettings(req.user.id, req.body.theme, req.body.data);
  res.json({ success: true, ...data });
});

export const changePassword = asyncHandler(async (req, res) => {
  const data = await svc.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
  res.json({ success: true, ...data });
});

export const listEmployees = asyncHandler(async (req, res) => {
  const data = await svc.listEmployees(req.user.businessId);
  res.json({ success: true, employees: data });
});

export const createEmployee = asyncHandler(async (req, res) => {
  const data = await svc.createEmployee(req.user.businessId, req.user.branchId, req.body);
  res.status(201).json({ success: true, employee: data });
});

export const toggleEmployee = asyncHandler(async (req, res) => {
  const data = await svc.toggleEmployee(req.user.businessId, req.params.id);
  res.json({ success: true, employee: data });
});