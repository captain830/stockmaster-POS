import { prisma } from '../config/prisma.js';
import { badRequest, notFound } from '../utils/httpError.js';

export async function listPurchases(businessId, query = {}) {
  const { supplierId, status, page = 1, limit = 20 } = query;
  const where = { businessId };
  if (supplierId) where.supplierId = supplierId;
  if (status) where.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total, agg] = await Promise.all([
    prisma.purchase.findMany({
      where, skip, take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        supplier: { select: { id: true, name: true } },
        user: { select: { fullName: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.purchase.count({ where }),
    prisma.purchase.aggregate({ where, _sum: { totalAmount: true } }),
  ]);

  return {
    items, total,
    totalAmount: Number(agg._sum.totalAmount || 0),
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)) || 1,
  };
}

export async function getPurchase(businessId, id) {
  const purchase = await prisma.purchase.findFirst({
    where: { id, businessId },
    include: {
      items: { include: { product: { select: { name: true, sku: true } } } },
      supplier: true,
      user: { select: { fullName: true } },
      branch: { select: { name: true } },
    },
  });
  if (!purchase) throw notFound('Purchase not found');
  return purchase;
}

export async function createPurchase(businessId, branchId, userId, data) {
  return prisma.$transaction(async (tx) => {
    let subtotal = 0;
    const itemsData = [];

    for (const item of data.items) {
      const lineTotal = item.quantity * item.unitCost;
      subtotal += lineTotal;
      itemsData.push({
        productId: item.productId,
        quantity: item.quantity,
        unitCost: item.unitCost,
        lineTotal,
        receivedQty: item.receivedQty || item.quantity,
      });
    }

    const totalAmount = subtotal - (data.discount || 0) + (data.taxAmount || 0);
    const amountPaid = data.amountPaid || 0;
    const balanceDue = totalAmount - amountPaid;

    return tx.purchase.create({
      data: {
        businessId, branchId, userId,
        supplierId: data.supplierId || null,
        invoiceNumber: data.invoiceNumber || null,
        poNumber: data.poNumber || null,
        subtotal, discount: data.discount || 0,
        taxAmount: data.taxAmount || 0,
        totalAmount, amountPaid, balanceDue,
        status: data.status || 'RECEIVED',
        notes: data.notes,
        items: { create: itemsData },
      },
      include: { items: true, supplier: true },
    });
  });
}

export async function receiveStock(businessId, branchId, userId, purchaseId) {
  return prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.findFirst({
      where: { id: purchaseId, businessId },
      include: { items: true },
    });
    if (!purchase) throw notFound('Purchase not found');
    if (purchase.status === 'RECEIVED') throw badRequest('Already received');

    for (const item of purchase.items) {
      const toReceive = Number(item.quantity) - Number(item.receivedQty);
      if (toReceive <= 0) continue;

      const stock = await tx.stock.upsert({
        where: { branchId_productId: { branchId, productId: item.productId } },
        create: {
          businessId, branchId, productId: item.productId, quantity: 0,
        },
        update: {},
      });

      const newQty = Number(stock.quantity) + toReceive;
      await tx.stock.update({ where: { id: stock.id }, data: { quantity: newQty } });

      await tx.stockMovement.create({
        data: {
          businessId, branchId, productId: item.productId, userId,
          type: 'PURCHASE', quantity: toReceive,
          balanceAfter: newQty, reference: purchase.id,
          reason: `Purchase ${purchase.poNumber || purchase.id}`,
        },
      });

      await tx.purchaseItem.update({
        where: { id: item.id },
        data: { receivedQty: item.quantity },
      });
    }

    await tx.purchase.update({
      where: { id: purchaseId },
      data: { status: 'RECEIVED', receivedAt: new Date() },
    });

    return { message: 'Stock received' };
  });
}