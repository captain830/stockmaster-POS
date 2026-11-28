import { prisma } from '../config/prisma.js';
import { notFound } from '../utils/httpError.js';

export async function listPayments(businessId, query = {}) {
  const { method, status, from, to, page = 1, limit = 20 } = query;

  const where = { sale: { businessId } };
  if (method) where.method = method;
  if (status) where.status = status;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total, agg] = await Promise.all([
    prisma.salePayment.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        sale: {
          select: {
            id: true,
            receiptNumber: true,
            totalAmount: true,
            createdAt: true,
            user: { select: { fullName: true } },
          },
        },
      },
    }),
    prisma.salePayment.count({ where }),
    prisma.salePayment.groupBy({
      by: ['method'],
      where,
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  const totals = agg.reduce(
    (acc, g) => {
      acc.byMethod[g.method] = {
        amount: Number(g._sum.amount || 0),
        count: g._count,
      };
      acc.grand += Number(g._sum.amount || 0);
      return acc;
    },
    { byMethod: {}, grand: 0 }
  );

  return {
    items,
    totals,
    total,
    page: Number(page),
    pageSize: Number(limit),
    totalPages: Math.ceil(total / Number(limit)) || 1,
  };
}

export async function getPayment(businessId, id) {
  const payment = await prisma.salePayment.findFirst({
    where: { id, sale: { businessId } },
    include: {
      sale: {
        include: {
          items: true,
          customer: { select: { id: true, name: true, phone: true } },
          user: { select: { id: true, fullName: true, email: true } },
          branch: { select: { id: true, name: true, code: true } },
          payments: true,
        },
      },
    },
  });
  if (!payment) throw notFound('Payment not found');
  return payment;
}