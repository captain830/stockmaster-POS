import { prisma } from '../config/prisma.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { badRequest } from '../utils/httpError.js';

export async function getBusinessSettings(businessId) {
  const [business, settings] = await Promise.all([
    prisma.business.findUnique({ where: { id: businessId } }),
    prisma.businessSetting.findUnique({ where: { businessId } }),
  ]);
  return { business, settings: settings?.data || {} };
}

export async function updateBusinessSettings(businessId, data) {
  const { business: businessData, settings: settingsData } = data;

  return prisma.$transaction(async (tx) => {
    if (businessData) {
      await tx.business.update({
        where: { id: businessId },
        data: {
          name: businessData.name,
          phone: businessData.phone,
          email: businessData.email,
          address: businessData.address,
          kraPin: businessData.kraPin,
          currency: businessData.currency,
          currencySymbol: businessData.currencySymbol,
          logo: businessData.logo,
          businessType: businessData.businessType,
        },
      });
    }

    if (settingsData) {
      await tx.businessSetting.upsert({
        where: { businessId },
        create: { businessId, data: settingsData },
        update: { data: settingsData },
      });
    }

    return { message: 'Updated' };
  });
}

export async function getUserSettings(userId) {
  const setting = await prisma.userSetting.findUnique({ where: { userId } });
  return { theme: setting?.theme || 'blue', data: setting?.data || {} };
}

export async function updateUserSettings(userId, theme, data) {
  await prisma.userSetting.upsert({
    where: { userId },
    create: { userId, theme, data: data || {} },
    update: { theme, data: data || {} },
  });
  return { message: 'Updated' };
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const ok = await comparePassword(currentPassword, user.passwordHash);
  if (!ok) throw badRequest('Current password is incorrect');
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  return { message: 'Password updated' };
}

export async function listEmployees(businessId) {
  return prisma.user.findMany({
    where: { businessId },
    select: {
      id: true, fullName: true, email: true, phone: true,
      role: true, isActive: true, lastLoginAt: true, createdAt: true,
    },
    orderBy: { fullName: 'asc' },
  });
}

export async function createEmployee(businessId, branchId, data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw badRequest('Email already registered');

  return prisma.user.create({
    data: {
      businessId, branchId,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone || null,
      passwordHash: await hashPassword(data.password),
      role: data.role,
    },
    select: { id: true, fullName: true, email: true, role: true },
  });
}

export async function toggleEmployee(businessId, id) {
  const user = await prisma.user.findFirst({ where: { id, businessId } });
  if (!user) throw badRequest('User not found');

  if (user.role === 'OWNER') {
    throw badRequest('Cannot deactivate the business owner');
  }

  // Also prevent the current logged-in user from deactivating themselves
  // (The controller can pass currentUserId if needed — see controller below)

  return prisma.user.update({
    where: { id },
    data: { isActive: !user.isActive },
  });
}