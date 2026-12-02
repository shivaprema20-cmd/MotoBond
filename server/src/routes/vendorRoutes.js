import { Router } from 'express';
import {
  listVendors,
  getVendorById,
  createVendor,
  updateVendor,
  deactivateVendor,
} from '../controllers/vendorController.js';
import { validate } from '../middleware/validate.js';
import {
  createVendorSchema,
  updateVendorSchema,
} from '../validators/vendorValidator.js';

const router = Router();

router.get('/', listVendors);
router.get('/:id', getVendorById);
router.post('/', validate(createVendorSchema), createVendor);
router.put('/:id', validate(updateVendorSchema), updateVendor);
router.patch('/:id', validate(updateVendorSchema), updateVendor);
router.delete('/:id', deactivateVendor);

export default router;
