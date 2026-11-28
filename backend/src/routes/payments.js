import { Router } from 'express';
import * as ctrl from '../controllers/paymentController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', authorize('OWNER', 'MANAGER', 'SUPER_ADMIN'), ctrl.list);
router.get('/:id', authorize('OWNER', 'MANAGER', 'SUPER_ADMIN'), ctrl.get);

export default router;