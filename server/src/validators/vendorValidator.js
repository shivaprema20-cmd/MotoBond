import { z } from 'zod';

export const createVendorSchema = z.object({
  name: z.string().trim().min(2, 'Vendor name is required').max(140),
  contactPerson: z.string().trim().min(2, 'Contact person is required').max(100),
  phone: z.string().trim().min(5, 'Phone number is required').max(30),
  email: z.string().trim().email('Invalid email address').max(120),
  address: z.string().trim().min(3, 'Address is required').max(300),
  isActive: z.boolean().optional(),
});

export const updateVendorSchema = createVendorSchema.partial();
