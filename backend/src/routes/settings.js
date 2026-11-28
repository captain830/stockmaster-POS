import { Router } from 'express';
import * as ctrl from '../controllers/settingsController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/business', ctrl.getBusiness);
router.put('/business', authorize('OWNER', 'SUPER_ADMIN'), ctrl.updateBusiness);

router.get('/user', ctrl.getUser);
router.put('/user', ctrl.updateUser);
router.post('/change-password', ctrl.changePassword);

router.get('/employees', authorize('OWNER', 'MANAGER', 'SUPER_ADMIN'), ctrl.listEmployees);
router.post('/employees', authorize('OWNER', 'MANAGER', 'SUPER_ADMIN'), ctrl.createEmployee);
router.put('/employees/:id/toggle', authorize('OWNER', 'SUPER_ADMIN'), ctrl.toggleEmployee);

export default router;