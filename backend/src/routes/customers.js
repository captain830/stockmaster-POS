import { Router } from 'express';
import * as ctrl from '../controllers/customerController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);
router.post('/', authorize('OWNER', 'MANAGER', 'CASHIER'), ctrl.create);
router.put('/:id', authorize('OWNER', 'MANAGER'), ctrl.update);
router.delete('/:id', authorize('OWNER', 'MANAGER'), ctrl.remove);

export default router;