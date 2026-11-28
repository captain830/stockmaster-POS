import { Router } from 'express';
import * as ctrl from '../controllers/supplierController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { supplierSchema } from '../validators/productValidator.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);
router.post('/', authorize('OWNER', 'MANAGER'), validate(supplierSchema), ctrl.create);
router.put('/:id', authorize('OWNER', 'MANAGER'), validate(supplierSchema), ctrl.update);
router.delete('/:id', authorize('OWNER', 'MANAGER'), ctrl.remove);

export default router;