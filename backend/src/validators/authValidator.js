import { z } from 'zod';

export const registerSchema = z.object({
  businessName: z.string().min(2).max(120),
  businessType: z.enum([
    'RETAIL', 'SUPERMARKET', 'HARDWARE', 'BAR', 'RESTAURANT',
    'PHARMACY', 'ELECTRONICS', 'BOUTIQUE', 'WHOLESALE', 'GENERAL',
  ]).default('RETAIL'),
  currency: z.string().min(2).max(6).default('KES'),
  ownerFullName: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(7).max(20).optional(),
  password: z.string().min(8).max(72),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(72),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(72),
});