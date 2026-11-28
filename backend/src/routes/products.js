import { Router } from 'express';
import * as ctrl from '../controllers/productController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { productSchema, stockAdjustSchema } from '../validators/productValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', ctrl.list);
router.get('/movements', ctrl.movements);
router.get('/:id', ctrl.get);

router.post(
  '/',
  authorize('OWNER', 'MANAGER', 'STOREKEEPER'),
  validate(productSchema),
  ctrl.create,
);

router.put(
  '/:id',
  authorize('OWNER', 'MANAGER', 'STOREKEEPER'),
  validate(productSchema),
  ctrl.update,
);

router.delete('/:id', authorize('OWNER', 'MANAGER'), ctrl.remove);

router.post(
  '/adjust',
  authorize('OWNER', 'MANAGER', 'STOREKEEPER'),
  validate(stockAdjustSchema),
  ctrl.adjust,
);

export default router;