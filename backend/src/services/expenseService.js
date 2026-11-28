import { prisma } from '../config/prisma.js';
import { notFound } from '../utils/httpError.js';

export async function listExpenses(businessId, query = {}) {
  const { categoryId, from, to, page = 1, limit = 20 } = query;
  const where = { businessId };
  if (categoryId) where.categoryId = categoryId;
  if (from || to) {
    where.expenseDate = {};
    if (from) where.expenseDate.gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      where.expenseDate.lte = end;
    }
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total, agg] = await Promise.all([
    prisma.expense.findMany({
      where, skip, take: Number(limit),
      orderBy: { expenseDate: 'desc' },
      include: {
        category: { select: { name: true } },
        user: { select: { fullName: true } },
      },
    }),
    prisma.expense.count({ where }),
    prisma.expense.aggregate({ where, _sum: { amount: true } }),
  ]);

  return {
    items, total,
    totalAmount: Number(agg._sum.amount || 0),
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)) || 1,
  };
}

export async function createExpense(businessId, branchId, userId, data) {
  return prisma.expense.create({
    data: {
      businessId, branchId, userId,
      categoryId: data.categoryId || null,
      description: data.description,
      amount: data.amount,
      paymentMethod: data.paymentMethod || 'CASH',
      reference: data.reference || null,
      expenseDate: data.expenseDate ? new Date(data.expenseDate) : new Date(),
      status: 'APPROVED',
    },
  });
}

export async function deleteExpense(businessId, id) {
  const expense = await prisma.expense.findFirst({ where: { id, businessId } });
  if (!expense) throw notFound('Expense not found');
  await prisma.expense.delete({ where: { id } });
  return { message: 'Deleted' };
}

export async function listCategories(businessId) {
  return prisma.expenseCategory.findMany({
    where: { businessId },
    orderBy: { name: 'asc' },
  });
}

export async function createCategory(businessId, name) {
  return prisma.expenseCategory.create({
    data: { businessId, name },
  });
}