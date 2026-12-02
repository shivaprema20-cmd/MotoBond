import { z } from 'zod';

export const createEnquirySchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Please provide a valid email address').max(120),
  phone: z.string().trim().min(5, 'Phone number is required').max(30),
  company: z.string().trim().min(2, 'Company name is required').max(140),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
});
