import { Router } from 'express';
import * as ctrl from '../controllers/reportController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.use(authorize('OWNER', 'MANAGER', 'SUPER_ADMIN'));

router.get('/summary', ctrl.summary);
router.get('/daily-chart', ctrl.dailyChart);
router.get('/by-category', ctrl.byCategory);
router.get('/top-products', ctrl.topProducts);
router.get('/payments', ctrl.payments);
router.get('/inventory-valuation', ctrl.inventoryValuation);
router.get('/by-cashier', ctrl.byCashier);

export default router;