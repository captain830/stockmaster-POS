import { prisma } from '../config/prisma.js';
import { badRequest, notFound } from '../utils/httpError.js';

async function generateReceiptNumber(tx, businessId) {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const count = await tx.sale.count({
    where: {
      businessId,
      createdAt: { gte: new Date(today.setHours(0, 0, 0, 0)) },
    },
  });
  return `REC-${dateStr}-${(count + 1).toString().padStart(4, '0')}`;
}

export async function processSale(businessId, branchId, userId, data) {
  return prisma.$transaction(async (tx) => {
    const receiptNumber = await generateReceiptNumber(tx, businessId);
    let subtotal = 0;
    const saleItemsData = [];

    for (const item of data.items) {
      const product = await tx.product.findFirst({
        where: { id: item.productId, businessId },
      });
      if (!product) throw badRequest(`Product not found: ${item.productId}`);

      const stock = await tx.stock.findUnique({
        where: { branchId_productId: { branchId, productId: item.productId } },
      });

      const currentQty = Number(stock?.quantity || 0);
      if (currentQty < item.quantity) {
        throw badRequest(`Insufficient stock for ${product.name}. Only ${currentQty} left.`);
      }

      const lineTotal = item.quantity * item.unitPrice;
      subtotal += lineTotal;

      saleItemsData.push({
        productId: product.id,
        productName: product.name,
        quantity: item.quantity,
        unit: product.baseUnit,
        unitPrice: item.unitPrice,
        costPrice: product.costPrice,
        lineTotal,
      });

      const newQty = currentQty - item.quantity;
      await tx.stock.update({ where: { id: stock.id }, data: { quantity: newQty } });

      await tx.stockMovement.create({
        data: {
          businessId, branchId, productId: product.id, userId,
          type: 'SALE', quantity: -item.quantity,
          balanceAfter: newQty, reference: receiptNumber,
        },
      });
    }

    const totalAmount = subtotal - data.discountAmount + data.taxAmount;
    const amountPaid = data.payments.reduce((s, p) => s + p.amount, 0);
    let status = 'COMPLETED';
    let balanceDue = 0;

    if (amountPaid < totalAmount) {
      const hasCredit = data.payments.some(p => p.method === 'CREDIT');
      if (!hasCredit) throw badRequest('Amount paid is less than total amount');
      balanceDue = totalAmount - amountPaid;
    }

    const changeAmount = amountPaid > totalAmount ? amountPaid - totalAmount : 0;

    const sale = await tx.sale.create({
      data: {
        businessId, branchId, userId,
        customerId: data.customerId || null,
        receiptNumber, subtotal,
        discountAmount: data.discountAmount,
        taxAmount: data.taxAmount,
        totalAmount, amountPaid, changeAmount, balanceDue, status,
        notes: data.notes,
        items: { create: saleItemsData },
        payments: {
          create: data.payments.map(p => ({
            method: p.method, amount: p.amount,
            reference: p.reference || null, status: 'SUCCESS',
          })),
        },
      },
      include: { items: true, payments: true },
    });

    if (data.customerId && balanceDue > 0) {
      await tx.customer.update({
        where: { id: data.customerId },
        data: { outstandingBal: { increment: balanceDue } },
      });
    }

    return sale;
  });
}

export async function listSales(businessId, query = {}) {
  const { status, paymentMethod, from, to, userId, page = 1, limit = 20 } = query;
  const where = { businessId };
  if (status) where.status = status;
  if (userId) where.userId = userId;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }
  if (paymentMethod) where.payments = { some: { method: paymentMethod } };

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total, agg] = await Promise.all([
    prisma.sale.findMany({
      where, skip, take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, fullName: true } },
        customer: { select: { id: true, name: true } },
        payments: true,
        _count: { select: { items: true } },
      },
    }),
    prisma.sale.count({ where }),
    prisma.sale.aggregate({ where, _sum: { totalAmount: true } }),
  ]);

  return {
    items, total,
    totalAmount: Number(agg._sum.totalAmount || 0),
    page: Number(page), pageSize: Number(limit),
    totalPages: Math.ceil(total / Number(limit)) || 1,
  };
}

export async function getSale(businessId, id) {
  const sale = await prisma.sale.findFirst({
    where: { id, businessId },
    include: {
      items: true, payments: true,
      user: { select: { id: true, fullName: true, email: true } },
      customer: { select: { id: true, name: true, phone: true, email: true } },
      branch: { select: { id: true, name: true, code: true } },
      business: {
        select: {
          name: true, phone: true, email: true, address: true,
          kraPin: true, currency: true, currencySymbol: true, logo: true,
        },
      },
    },
  });
  if (!sale) throw notFound('Sale not found');
  return sale;
}

export async function voidSale(businessId, branchId, userId, id, reason) {
  return prisma.$transaction(async (tx) => {
    const sale = await tx.sale.findFirst({
      where: { id, businessId },
      include: { items: true, payments: true },
    });
    if (!sale) throw notFound('Sale not found');
    if (sale.status === 'VOIDED') throw badRequest('Sale already voided');

    for (const item of sale.items) {
      const stock = await tx.stock.findUnique({
        where: { branchId_productId: { branchId, productId: item.productId } },
      });
      if (!stock) continue;

      const restoredQty = Number(stock.quantity) + Number(item.quantity);
      await tx.stock.update({ where: { id: stock.id }, data: { quantity: restoredQty } });

      await tx.stockMovement.create({
        data: {
          businessId, branchId, productId: item.productId, userId,
          type: 'RETURN_IN', quantity: Number(item.quantity),
          balanceAfter: restoredQty, reference: sale.receiptNumber,
          reason: reason || 'Sale voided',
        },
      });
    }

    await tx.salePayment.updateMany({ where: { saleId: id }, data: { status: 'FAILED' } });
    await tx.sale.update({
      where: { id },
      data: {
        status: 'VOIDED',
        notes: `${sale.notes || ''}\n[VOIDED] ${reason || 'No reason given'}`.trim(),
      },
    });

    return { message: 'Sale voided and stock restored' };
  });
}

export async function getOpenSession(businessId, branchId, userId) {
  return prisma.cashRegisterSession.findFirst({
    where: { businessId, branchId, userId, status: 'OPEN' },
    orderBy: { openedAt: 'desc' },
  });
}

export async function openSession(businessId, branchId, userId, openingCash) {
  const existing = await getOpenSession(businessId, branchId, userId);
  if (existing) throw badRequest('You already have an open register session');

  return prisma.cashRegisterSession.create({
    data: {
      businessId, branchId, userId,
      openingCash, expectedCash: openingCash, status: 'OPEN',
    },
  });
}

export async function closeSession(businessId, sessionId, userId, actualCash, notes) {
  const session = await prisma.cashRegisterSession.findFirst({
    where: { id: sessionId, businessId, userId, status: 'OPEN' },
  });
  if (!session) throw notFound('No open session found');

  const cashSales = await prisma.salePayment.aggregate({
    where: {
      sale: {
        businessId, userId, branchId: session.branchId,
        createdAt: { gte: session.openedAt },
        status: 'COMPLETED',
      },
      method: 'CASH', status: 'SUCCESS',
    },
    _sum: { amount: true },
  });

  const cashIn = Number(session.openingCash) + Number(cashSales._sum.amount || 0);
  const variance = Number(actualCash) - cashIn;

  return prisma.cashRegisterSession.update({
    where: { id: sessionId },
    data: {
      expectedCash: cashIn, actualCash, variance,
      status: 'CLOSED', closedAt: new Date(), notes,
    },
  });
}

export async function listSessions(businessId, query = {}) {
  const { status, page = 1, limit = 20 } = query;
  const where = { businessId };
  if (status) where.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    prisma.cashRegisterSession.findMany({
      where, skip, take: Number(limit),
      orderBy: { openedAt: 'desc' },
      include: {
        user: { select: { fullName: true } },
        branch: { select: { name: true } },
      },
    }),
    prisma.cashRegisterSession.count({ where }),
  ]);

  return {
    items, total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)) || 1,
  };
}