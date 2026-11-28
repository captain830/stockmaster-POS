import * as saleService from '../services/saleService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const createSale = asyncHandler(async (req, res) => {
  const sale = await saleService.processSale(
    req.user.businessId, req.user.branchId, req.user.id, req.body
  );
  res.status(201).json({ success: true, sale });
});

export const list = asyncHandler(async (req, res) => {
  const data = await saleService.listSales(req.user.businessId, req.query);
  res.json({ success: true, ...data });
});

export const getOne = asyncHandler(async (req, res) => {
  const sale = await saleService.getSale(req.user.businessId, req.params.id);
  res.json({ success: true, sale });
});

export const voidSale = asyncHandler(async (req, res) => {
  const result = await saleService.voidSale(
    req.user.businessId, req.user.branchId, req.user.id, req.params.id, req.body.reason
  );
  res.json({ success: true, ...result });
});

export const getOpen = asyncHandler(async (req, res) => {
  const session = await saleService.getOpenSession(
    req.user.businessId, req.user.branchId, req.user.id
  );
  res.json({ success: true, session });
});

export const openRegister = asyncHandler(async (req, res) => {
  const session = await saleService.openSession(
    req.user.businessId, req.user.branchId, req.user.id, req.body.openingCash
  );
  res.status(201).json({ success: true, session });
});

export const closeRegister = asyncHandler(async (req, res) => {
  const session = await saleService.closeSession(
    req.user.businessId, req.params.id, req.user.id, req.body.actualCash, req.body.notes
  );
  res.json({ success: true, session });
});

export const listSessions = asyncHandler(async (req, res) => {
  const data = await saleService.listSessions(req.user.businessId, req.query);
  res.json({ success: true, ...data });
});