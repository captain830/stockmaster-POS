import { Router } from 'express';
import * as ctrl from '../controllers/saleController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { saleSchema } from '../validators/saleValidator.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.post('/', validate(saleSchema), ctrl.createSale);
router.post('/:id/void', authorize('OWNER', 'MANAGER', 'SUPER_ADMIN'), ctrl.voidSale);

export default router;