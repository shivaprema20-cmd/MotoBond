import { Router } from 'express';
import {
  handleReceiveStock,
  handleCutStock,
  handleAdjustStock,
  handleDamageStock,
} from '../controllers/stockController.js';
import { validate } from '../middleware/validate.js';
import {
  receiveStockSchema,
  cutStockSchema,
  adjustStockSchema,
  damageStockSchema,
} from '../validators/stockValidator.js';

const router = Router();

router.post('/receive', validate(receiveStockSchema), handleReceiveStock);
router.post('/cut', validate(cutStockSchema), handleCutStock);
router.post('/adjust', validate(adjustStockSchema), handleAdjustStock);
router.post('/damage', validate(damageStockSchema), handleDamageStock);

export default router;
