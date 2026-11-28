import { z } from 'zod';

export const categorySchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().max(500).optional().or(z.literal('')),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

export const supplierSchema = z.object({
  name: z.string().min(1).max(120),
  contactPerson: z.string().max(120).optional().or(z.literal('')),
  phone: z.string().max(20).optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().max(500).optional().or(z.literal('')),
  kraPin: z.string().max(20).optional().or(z.literal('')),
  notes: z.string().max(500).optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

export const productSchema = z.object({
  name: z.string().min(1).max(120),
  sku: z.string().min(1).max(60),
  barcode: z.string().max(60).optional().or(z.literal('')),
  image: z.string().max(2000).optional().or(z.literal('')),
  description: z.string().max(2000).optional().or(z.literal('')),
  brand: z.string().max(120).optional().or(z.literal('')),
  categoryId: z.string().cuid().optional().nullable(),
  supplierId: z.string().cuid().optional().nullable(),
  costPrice: z.coerce.number().min(0),
  retailPrice: z.coerce.number().min(0),
  wholesalePrice: z.coerce.number().min(0).optional().nullable(),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  minStock: z.coerce.number().int().min(0).optional(),
  maxStock: z.coerce.number().int().min(0).optional().nullable(),
  reorderLevel: z.coerce.number().int().min(0).optional(),
  trackExpiry: z.boolean().optional(),
  trackBatches: z.boolean().optional(),
  isWeighed: z.boolean().optional(),
  baseUnit: z.string().min(1).max(20).optional(),
  isActive: z.boolean().optional(),
  openingStock: z.coerce.number().min(0).optional(),
});

export const stockAdjustSchema = z.object({
  productId: z.string().cuid(),
  type: z.enum(['IN', 'OUT', 'ADJUSTMENT', 'DAMAGE', 'EXPIRY']),
  quantity: z.coerce.number().refine((n) => n !== 0, 'Quantity cannot be zero'),
  reason: z.string().max(500).optional().or(z.literal('')),
});