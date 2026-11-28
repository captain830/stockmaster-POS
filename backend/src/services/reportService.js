import { prisma } from '../config/prisma.js';

function dateRange(from, to) {
  const start = from ? new Date(from) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  start.setHours(0, 0, 0, 0);
  const end = to ? new Date(to) : new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export async function getSalesSummary(businessId, query) {
  const { start, end } = dateRange(query.from, query.to);

  const [sales, expenses, purchases] = await Promise.all([
    prisma.sale.aggregate({
      where: { businessId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
      _sum: { totalAmount: true, taxAmount: true, discountAmount: true },
      _count: true,
    }),
    prisma.expense.aggregate({
      where: { businessId, expenseDate: { gte: start, lte: end } },
      _sum: { amount: true },
    }),
    prisma.purchase.aggregate({
      where: { businessId, status: 'RECEIVED', createdAt: { gte: start, lte: end } },
      _sum: { totalAmount: true },
    }),
  ]);

  const grossProfit = await prisma.saleItem.findMany({
    where: {
      sale: { businessId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
    },
    select: { quantity: true, unitPrice: true, costPrice: true },
  });

  const profit = grossProfit.reduce((sum, item) => {
    return sum + (Number(item.unitPrice) - Number(item.costPrice)) * Number(item.quantity);
  }, 0);

  const revenue = Number(sales._sum.totalAmount || 0);
  const expensesTotal = Number(expenses._sum.amount || 0);

  return {
    revenue,
    salesCount: sales._count,
    tax: Number(sales._sum.taxAmount || 0),
    discount: Number(sales._sum.discountAmount || 0),
    expenses: expensesTotal,
    purchases: Number(purchases._sum.totalAmount || 0),
    grossProfit: profit,
    netProfit: profit - expensesTotal,
    from: start,
    to: end,
  };
}

export async function getDailySalesChart(businessId, query) {
  const { start, end } = dateRange(query.from, query.to);
  const sales = await prisma.sale.findMany({
    where: { businessId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
    select: { createdAt: true, totalAmount: true },
    orderBy: { createdAt: 'asc' },
  });

  const byDay = {};
  sales.forEach((s) => {
    const day = s.createdAt.toISOString().slice(0, 10);
    byDay[day] = (byDay[day] || 0) + Number(s.totalAmount);
  });

  return Object.entries(byDay).map(([date, amount]) => ({ date, amount }));
}

export async function getSalesByCategory(businessId, query) {
  const { start, end } = dateRange(query.from, query.to);
  const items = await prisma.saleItem.findMany({
    where: {
      sale: { businessId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
    },
    include: { product: { include: { category: true } } },
  });

  const byCategory = {};
  items.forEach((item) => {
    const cat = item.product.category?.name || 'Uncategorized';
    byCategory[cat] = (byCategory[cat] || 0) + Number(item.lineTotal);
  });

  return Object.entries(byCategory).map(([name, value]) => ({ name, value }));
}

export async function getTopProducts(businessId, query) {
  const { start, end } = dateRange(query.from, query.to);
  const items = await prisma.saleItem.groupBy({
    by: ['productId', 'productName'],
    where: {
      sale: { businessId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
    },
    _sum: { quantity: true, lineTotal: true },
    orderBy: { _sum: { lineTotal: 'desc' } },
    take: 10,
  });

  return items.map((i) => ({
    name: i.productName,
    quantity: Number(i._sum.quantity || 0),
    revenue: Number(i._sum.lineTotal || 0),
  }));
}

export async function getPaymentBreakdown(businessId, query) {
  const { start, end } = dateRange(query.from, query.to);
  const payments = await prisma.salePayment.groupBy({
    by: ['method'],
    where: {
      sale: { businessId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
      status: 'SUCCESS',
    },
    _sum: { amount: true },
    _count: true,
  });

  return payments.map((p) => ({
    method: p.method,
    amount: Number(p._sum.amount || 0),
    count: p._count,
  }));
}

export async function getInventoryValuation(businessId) {
  const products = await prisma.product.findMany({
    where: { businessId, isActive: true },
    include: {
      stock: { select: { quantity: true } },
    },
  });

  let costValue = 0;
  let retailValue = 0;
  let totalItems = 0;

  products.forEach((p) => {
    const qty = Number(p.stock?.[0]?.quantity || 0);
    costValue += qty * Number(p.costPrice);
    retailValue += qty * Number(p.retailPrice);
    totalItems += qty;
  });

  return {
    productCount: products.length,
    totalItems,
    costValue,
    retailValue,
    potentialProfit: retailValue - costValue,
  };
}

export async function getSalesByCashier(businessId, query) {
  const { start, end } = dateRange(query.from, query.to);
  const sales = await prisma.sale.groupBy({
    by: ['userId'],
    where: { businessId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
    _sum: { totalAmount: true },
    _count: true,
  });

  const userIds = sales.map((s) => s.userId);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, fullName: true },
  });
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.fullName]));

  return sales.map((s) => ({
    cashier: userMap[s.userId] || 'Unknown',
    total: Number(s._sum.totalAmount || 0),
    count: s._count,
  }));
}