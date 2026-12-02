import { Router } from 'express';
import {
  createEnquiry,
  listEnquiries,
} from '../controllers/enquiryController.js';
import { validate } from '../middleware/validate.js';
import { createEnquirySchema } from '../validators/enquiryValidator.js';

const router = Router();

router.get('/', listEnquiries);
router.post('/', validate(createEnquirySchema), createEnquiry);

export default router;
