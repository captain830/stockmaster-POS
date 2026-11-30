import { Router } from 'express';
import * as ctrl from '../controllers/returnController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/search-sales', ctrl.searchSales);
router.get('/:id', ctrl.getOne);
router.post('/', authorize('OWNER', 'MANAGER', 'CASHIER'), ctrl.create);

export default router;