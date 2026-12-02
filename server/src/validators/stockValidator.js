import { z } from 'zod';

const objectIdOrString = z.string().trim().min(1, 'ID is required');

export const receiveStockSchema = z.object({
  productId: objectIdOrString,
  vendorId: objectIdOrString,
  rollCount: z.coerce
    .number()
    .int('Number of rolls must be a whole number')
    .min(1, 'Must receive at least 1 roll')
    .max(500, 'Cannot receive more than 500 rolls at once'),
  lengthPerRoll: z.coerce
    .number()
    .positive('Length per roll must be greater than 0'),
  unitCostPerMetre: z.coerce
    .number()
    .min(0, 'Unit cost per metre cannot be negative'),
  receivedAt: z.coerce.date().optional(),
  purchaseRef: z.string().trim().max(80).optional().default(''),
  note: z.string().trim().max(300).optional().default(''),
});

export const cutStockSchema = z.object({
  rollId: objectIdOrString,
  cutLength: z.coerce
    .number()
    .positive('Cut length must be greater than 0'),
  note: z.string().trim().max(300).optional().default(''),
});

export const adjustStockSchema = z.object({
  rollId: objectIdOrString,
  newLength: z.coerce
    .number()
    .min(0, 'Adjusted length cannot be negative'),
  note: z
    .string()
    .trim()
    .min(3, 'A mandatory reason (at least 3 characters) is required for stock adjustments')
    .max(300),
});

export const damageStockSchema = z.object({
  rollId: objectIdOrString,
  note: z.string().trim().max(300).optional().default('Marked as damaged'),
});
