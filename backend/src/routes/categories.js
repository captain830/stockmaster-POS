import { Router } from 'express';
import * as ctrl from '../controllers/categoryController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { categorySchema } from '../validators/productValidator.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', authorize('OWNER', 'MANAGER'), validate(categorySchema), ctrl.create);
router.put('/:id', authorize('OWNER', 'MANAGER'), validate(categorySchema), ctrl.update);
router.delete('/:id', authorize('OWNER', 'MANAGER'), ctrl.remove);

export default router;