import { Router } from 'express';
import productRoutes from './productRoutes.js';
import vendorRoutes from './vendorRoutes.js';
import rollRoutes from './rollRoutes.js';
import stockRoutes from './stockRoutes.js';
import transactionRoutes from './transactionRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import enquiryRoutes from './enquiryRoutes.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/health', (_req, res) => {
  return sendSuccess(
    res,
    200,
    { status: 'ok', company: 'Motobond Industries', timestamp: new Date().toISOString() },
    'Motobond Industries API is healthy'
  );
});

router.use('/products', productRoutes);
router.use('/vendors', vendorRoutes);
router.use('/rolls', rollRoutes);
router.use('/stock', stockRoutes);
router.use('/transactions', transactionRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/enquiries', enquiryRoutes);

export default router;
