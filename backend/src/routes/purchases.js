import { Router } from 'express';
import * as ctrl from '../controllers/purchaseController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);
router.post('/', authorize('OWNER', 'MANAGER', 'STOREKEEPER'), ctrl.create);
router.post('/:id/receive', authorize('OWNER', 'MANAGER', 'STOREKEEPER'), ctrl.receive);

export default router;