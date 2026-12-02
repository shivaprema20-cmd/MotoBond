import { Router } from 'express';
import {
  getCategories,
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deactivateProduct,
} from '../controllers/productController.js';
import { validate } from '../middleware/validate.js';
import {
  createProductSchema,
  updateProductSchema,
} from '../validators/productValidator.js';

const router = Router();

router.get('/categories', getCategories);
router.get('/', listProducts);
router.get('/:id', getProductById);
router.post('/', validate(createProductSchema), createProduct);
router.put('/:id', validate(updateProductSchema), updateProduct);
router.patch('/:id', validate(updateProductSchema), updateProduct);
router.delete('/:id', deactivateProduct);

export default router;
