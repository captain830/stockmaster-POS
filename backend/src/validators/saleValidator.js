import { z } from 'zod';

export const saleSchema = z.object({
  customerId: z.string().cuid().optional().nullable(),
  items: z.array(
    z.object({
      productId: z.string().cuid(),
      quantity: z.number().positive('Quantity must be greater than 0'),
      unitPrice: z.number().min(0),
    })
  ).min(1, 'Cart cannot be empty'),
  payments: z.array(
    z.object({
      method: z.enum(['CASH', 'MPESA', 'CARD', 'BANK', 'CREDIT']),
      amount: z.number().min(0),
      reference: z.string().optional(),
    })
  ).min(1, 'At least one payment method is required'),
  discountAmount: z.number().min(0).default(0),
  taxAmount: z.number().min(0).default(0),
  notes: z.string().optional(),
});