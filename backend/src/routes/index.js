import { Router } from 'express';
import authRoutes from './auth.js';
import productsRoutes from './products.js';
import categoriesRoutes from './categories.js';
import suppliersRoutes from './suppliers.js';
import dashboardRoutes from './dashboard.js';
import paymentsRoutes from './payments.js';
import salesRoutes from './sales.js';
import uploadRoutes from './upload.js';
import cashRegisterRoutes from './cashRegister.js';
import customerRoutes from './customers.js';
import purchaseRoutes from './purchases.js';
import expenseRoutes from './expenses.js';
import reportRoutes from './reports.js';
import settingsRoutes from './settings.js';
import returnRoutes from './returns.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    success: true,
    name: 'StockMaster POS API',
    version: '1.0.0',
    phase: 2,
    timestamp: new Date().toISOString(),
  });
});

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/products', productsRoutes);
router.use('/categories', categoriesRoutes);
router.use('/suppliers', suppliersRoutes);
router.use('/payments', paymentsRoutes);
router.use('/sales', salesRoutes);
router.use('/upload', uploadRoutes);
router.use('/cash-register', cashRegisterRoutes);
router.use('/customers', customerRoutes);
router.use('/purchases', purchaseRoutes);
router.use('/expenses', expenseRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingsRoutes);
router.use('/returns', returnRoutes);

export default router;