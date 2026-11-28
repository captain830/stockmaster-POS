import { Router } from 'express';
import * as ctrl from '../controllers/expenseController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', authorize('OWNER', 'MANAGER'), ctrl.create);
router.delete('/:id', authorize('OWNER', 'MANAGER'), ctrl.remove);
router.get('/categories', ctrl.categories);
router.post('/categories', authorize('OWNER', 'MANAGER'), ctrl.createCategory);

export default router;