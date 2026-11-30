import { prisma } from '../config/prisma.js';

export async function getDashboardStats(businessId, branchId) {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    todaySales,
    weekSales,
    monthSales,
    productCount,
    customerCount,
    supplierCount,
    lowStockCount,
    outOfStockCount,
    recentSales,
    lowStockProducts,
  ] = await Promise.all([
    prisma.sale.aggregate({
      where: {
        businessId,
        ...(branchId && { branchId }),
        status: 'COMPLETED',
        createdAt: { gte: startOfDay },
      },
      _sum: { totalAmount: true },
      _count: true,
    }),
    prisma.sale.aggregate({
      where: {
        businessId,
        ...(branchId && { branchId }),
        status: 'COMPLETED',
        createdAt: { gte: startOfWeek },
      },
      _sum: { totalAmount: true },
    }),
    prisma.sale.aggregate({
      where: {
        businessId,
        ...(branchId && { branchId }),
        status: 'COMPLETED',
        createdAt: { gte: startOfMonth },
      },
      _sum: { totalAmount: true },
    }),
    prisma.product.count({ where: { businessId, isActive: true } }),
    prisma.customer.count({ where: { businessId } }),
    prisma.supplier.count({ where: { businessId, isActive: true } }),

    // Low stock: qty > 0 and qty <= reorderLevel
    prisma.$queryRaw`
      SELECT COUNT(*)::int as count FROM stock s
      JOIN product p ON p.id = s."productId"
      WHERE s."businessId" = ${businessId}
        AND p."isActive" = true
        AND s.quantity > 0
        AND s.quantity <= p."reorderLevel"
    `,

    // Out of stock: qty <= 0
    prisma.$queryRaw`
      SELECT COUNT(*)::int as count FROM stock s
      JOIN product p ON p.id = s."productId"
      WHERE s."businessId" = ${businessId}
        AND p."isActive" = true
        AND s.quantity <= 0
    `,

    prisma.sale.findMany({
      where: { businessId, ...(branchId && { branchId }), status: 'COMPLETED' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        receiptNumber: true,
        totalAmount: true,
        createdAt: true,
        user: { select: { fullName: true } },
        _count: { select: { items: true } },
      },
    }),

    // Low stock products list
    prisma.$queryRaw`
      SELECT p.id, p.name, p.sku, p."baseUnit", p."reorderLevel",
             s.quantity as "currentStock"
      FROM product p
      JOIN stock s ON s."productId" = p.id
      WHERE p."businessId" = ${businessId}
        AND p."isActive" = true
        AND s.quantity <= p."reorderLevel"
      ORDER BY s.quantity ASC
      LIMIT 5
    `,
  ]);

  return {
    sales: {
      today: Number(todaySales._sum.totalAmount || 0),
      todayCount: todaySales._count,
      week: Number(weekSales._sum.totalAmount || 0),
      month: Number(monthSales._sum.totalAmount || 0),
    },
    counts: {
      products: productCount,
      customers: customerCount,
      suppliers: supplierCount,
      lowStock: Number(lowStockCount[0]?.count || 0),
      outOfStock: Number(outOfStockCount[0]?.count || 0),
    },
    recentSales,
    lowStockProducts: lowStockProducts.map((p) => ({
      ...p,
      reorderLevel: Number(p.reorderLevel),
      currentStock: Number(p.currentStock),
    })),
  };
}
