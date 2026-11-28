import { Router } from 'express';
import * as ctrl from '../controllers/saleController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/open', ctrl.getOpen);
router.post('/open', ctrl.openRegister);
router.post('/:id/close', ctrl.closeRegister);
router.get('/sessions', ctrl.listSessions);

export default router;