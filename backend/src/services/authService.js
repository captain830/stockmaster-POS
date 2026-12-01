import { Resend } from 'resend';
import crypto from 'crypto';
import { prisma } from '../config/prisma.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import {
  signAccessToken, signRefreshToken, verifyRefreshToken,
} from '../utils/jwt.js';
import { badRequest, unauthorized } from '../utils/httpError.js';

const DEFAULT_EXPENSE_CATEGORIES = [
  'Rent', 'Electricity', 'Water', 'Transport', 'Salaries',
  'Repairs', 'Internet', 'Security', 'Other',
];
const resend = new Resend(process.env.RESEND_API_KEY);

function buildTokenPayload(user) {
  return {
    sub: user.id,
    role: user.role,
    businessId: user.businessId,
    branchId: user.branchId,
  };
}

export async function registerBusiness(input) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw badRequest('Email already registered');

  const passwordHash = await hashPassword(input.password);

  const result = await prisma.$transaction(async (tx) => {
    const business = await tx.business.create({
      data: {
        name: input.businessName,
        businessType: input.businessType,
        currency: input.currency,
        currencySymbol: input.currency === 'KES' ? 'KSh' : input.currency,
      },
    });

    const branch = await tx.branch.create({
      data: {
        businessId: business.id,
        name: 'Main Branch',
        code: 'MAIN',
        isMain: true,
      },
    });

    const user = await tx.user.create({
      data: {
        businessId: business.id,
        branchId: branch.id,
        fullName: input.ownerFullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: 'OWNER',
      },
    });

    await tx.businessSetting.create({
      data: {
        businessId: business.id,
        data: {
          receiptFooter: 'Thank you for your business!',
          lowStockThreshold: 5,
          allowNegativeStock: false,
          taxEnabled: true,
          defaultTaxRate: 16,
        },
      },
    });

    await tx.userSetting.create({
      data: { userId: user.id, theme: 'blue', data: {} },
    });

    await tx.expenseCategory.createMany({
      data: DEFAULT_EXPENSE_CATEGORIES.map((name) => ({
        businessId: business.id, name,
      })),
    });

    await tx.notification.create({
      data: {
        businessId: business.id,
        userId: user.id,
        type: 'GENERAL',
        title: 'Welcome to StockMaster POS',
        message: `Business "${business.name}" created. Start by adding products.`,
      },
    });

    return { business, user, branch };
  });

  const accessToken = signAccessToken(buildTokenPayload(result.user));
  const refreshToken = signRefreshToken(buildTokenPayload(result.user));

  return {
    accessToken,
    refreshToken,
    user: sanitize(result.user),
    business: result.business,
    branch: result.branch,
  };
}

export async function login(input) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw unauthorized('Invalid credentials');
  if (!user.isActive) throw unauthorized('Account disabled');

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw unauthorized('Account temporarily locked');
  }

  const ok = await comparePassword(input.password, user.passwordHash);
  if (!ok) {
    const failed = user.failedAttempts + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedAttempts: failed,
        lockedUntil: failed >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null,
      },
    });
    throw unauthorized('Invalid credentials');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  });

  const accessToken = signAccessToken(buildTokenPayload(user));
  const refreshToken = signRefreshToken(buildTokenPayload(user));

  return { accessToken, refreshToken, user: sanitize(user) };
}

export async function refresh(refreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw unauthorized('Invalid refresh token');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.isActive) throw unauthorized('User unavailable');
  return {
    accessToken: signAccessToken(buildTokenPayload(user)),
    refreshToken: signRefreshToken(buildTokenPayload(user)),
  };
}

export async function me(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, email: true, fullName: true, role: true,
      businessId: true, branchId: true, isActive: true,
      business: { 
        select: { 
          id: true, 
          name: true, 
          currency: true, 
          currencySymbol: true, 
          logo: true // <--- THIS IS MISSING
        } 
      },
      branch: { select: { id: true, name: true, code: true } },
    },
  });
  if (!user) throw unauthorized();
  return user;
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw unauthorized();
  const ok = await comparePassword(currentPassword, user.passwordHash);
  if (!ok) throw badRequest('Current password is incorrect');
  const newHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  });
  return { message: 'Password updated' };
}

export async function forgotPassword(email) {
  const user = await prisma.user.findUnique({ where: { email } });
  
  // Always return the same message so attackers can't guess emails
  const genericMessage = { message: 'If that email exists, a reset link was sent' };
  if (!user) return genericMessage;

  // 1. Create the reset token
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  
  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    },
  });
  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;

  // 2. Send the email using Resend
  try {
    const { data, error } = await resend.emails.send({
      from: 'StockMaster <onboarding@resend.dev>', // Use this for testing
      to: user.email, // Must be the email you signed up with on Resend for testing
      subject: 'Reset your StockMaster password',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>Hello ${user.fullName},</p>
          <p>You requested to reset your password. Click the button below to set a new one:</p>
          <a href="${resetUrl}" style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">
            Reset Password
          </a>
          <p>Or copy this link: <br> <a href="${resetUrl}">${resetUrl}</a></p>
          <p style="color: #666; font-size: 12px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
        </div>
      `,
    });

    if (error) {
      console.error('Resend Error:', error);
      return genericMessage; // Don't reveal the error to the client
    }

    console.log('Email sent successfully:', data?.id);
    return genericMessage;

  } catch (err) {
    console.error('Failed to send email:', err);
    return genericMessage;
  }
}

export async function resetPassword(token, newPassword) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const record = await prisma.passwordReset.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw badRequest('Invalid or expired reset token');
  }
  const newHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: newHash },
    }),
    prisma.passwordReset.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);
  return { message: 'Password reset successful' };
}

function sanitize(user) {
  const { passwordHash, twoFactorSecret, ...safe } = user;
  return safe;
}