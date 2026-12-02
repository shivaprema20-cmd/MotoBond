import { z } from 'zod';
import { PRODUCT_CATEGORIES } from '../models/Product.js';

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(160),
  sku: z
    .string()
    .trim()
    .min(2, 'SKU must be at least 2 characters')
    .max(60)
    .transform((v) => v.toUpperCase()),
  category: z.enum(PRODUCT_CATEGORIES, {
    errorMap: () => ({ message: 'Invalid tape category' }),
  }),
  widthMm: z.coerce.number().positive('Width (mm) must be greater than 0'),
  thickness: z.string().trim().min(1, 'Thickness is required').max(40),
  brand: z.string().trim().min(1, 'Brand/manufacturer is required').max(80),
  standardRollLength: z.coerce
    .number()
    .positive('Standard roll length (m) must be greater than 0'),
  purchasePrice: z.coerce.number().min(0, 'Purchase price cannot be negative'),
  sellingPrice: z.coerce.number().min(0, 'Selling price cannot be negative'),
  minStockLevel: z.coerce
    .number()
    .min(0, 'Minimum stock level cannot be negative')
    .default(100),
});

export const updateProductSchema = createProductSchema.partial().extend({
  isActive: z.boolean().optional(),
});
