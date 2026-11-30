import { prisma } from '../config/prisma.js';
import { badRequest, notFound } from '../utils/httpError.js';

// Generate return number: RET-YYYYMMDD-0001
async function generateReturnNumber(tx, businessId) {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const dateStr = `${year}${month}${day}`;
  const startOfDay = new Date(year, today.getMonth(), today.getDate(), 0, 0, 0, 0);

  const count = await tx.return.count({
    where: { businessId, createdAt: { gte: startOfDay } },
  });

  return `RET-${dateStr}-${(count + 1).toString().padStart(4, '0')}`;
}

export async function listReturns(businessId, query = {}) {
  const { from, to, page = 1, limit = 20 } = query;
  const where = { businessId };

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
    prisma.return.findMany({
      where, skip, take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        sale: { select: { receiptNumber: true, totalAmount: true } },
        items: { include: { return: false } },
      },
    }),
    prisma.return.count({ where }),
    prisma.return.aggregate({ where, _sum: { refundAmount: true } }),
  ]);

  return {
    items, total,
    totalRefunded: Number(agg._sum.refundAmount || 0),
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)) || 1,
  };
}

export async function getReturn(businessId, id) {
  const ret = await prisma.return.findFirst({
    where: { id, businessId },
    include: {
      sale: {
        include: {
          items: true,
          user: { select: { fullName: true } },
          customer: { select: { name: true, phone: true } },
          business: {
            select: {
              name: true, phone: true, address: true,
              kraPin: true, currency: true, currencySymbol: true, logo: true,
            },
          },
        },
      },
      items: true,
    },
  });
  if (!ret) throw notFound('Return not found');
  return ret;
}

export async function createReturn(businessId, branchId, userId, data) {
  return prisma.$transaction(async (tx) => {
    // 1. Fetch the sale
    const sale = await tx.sale.findFirst({
      where: { id: data.saleId, businessId, branchId },
      include: { items: true, payments: true, customer: true },
    });
    if (!sale) throw notFound('Sale not found');
    if (sale.status === 'VOIDED') throw badRequest('Cannot return against a voided sale');
    if (sale.status === 'REFUNDED') throw badRequest('Sale is already fully refunded');

    // 2. Validate items belong to the sale
    const returnItemsData = [];
    let refundAmount = 0;

    for (const item of data.items) {
      const saleItem = sale.items.find((si) => si.id === item.saleItemId);
      if (!saleItem) throw badRequest(`Item ${item.saleItemId} is not part of this sale`);

      if (item.quantity > Number(saleItem.quantity)) {
        throw badRequest(`Cannot return more than ${saleItem.quantity} of ${saleItem.productName}`);
      }

      // Prorate line total if quantity is a partial return
      const ratio = item.quantity / Number(saleItem.quantity);
      const lineRefund = Number(saleItem.lineTotal) * ratio;
      refundAmount += lineRefund;

      returnItemsData.push({
        productId: saleItem.productId,
        quantity: item.quantity,
        unitPrice: saleItem.unitPrice,
        lineTotal: lineRefund,
      });

      // 3. Restore stock if requested
      if (data.restock) {
        const stock = await tx.stock.findUnique({
          where: { branchId_productId: { branchId, productId: saleItem.productId } },
        });
        if (stock) {
          const newQty = Number(stock.quantity) + Number(item.quantity);
          await tx.stock.update({ where: { id: stock.id }, data: { quantity: newQty } });

          await tx.stockMovement.create({
            data: {
              businessId, branchId,
              productId: saleItem.productId, userId,
              type: 'RETURN_IN',
              quantity: Number(item.quantity),
              balanceAfter: newQty,
              reference: sale.receiptNumber,
              reason: data.reason || 'Return',
            },
          });
        }
      }
    }

    // 4. Generate return number
    const returnNumber = await generateReturnNumber(tx, businessId);

    // 5. Create the return record
    const ret = await tx.return.create({
      data: {
        businessId,
        saleId: sale.id,
        userId,
        returnNumber,
        reason: data.reason,
        refundMethod: data.refundMethod,
        refundAmount,
        restock: !!data.restock,
        status: 'COMPLETED',
        items: { create: returnItemsData },
      },
      include: { items: true },
    });

    // 6. Update sale status (PARTIALLY_REFUNDED or REFUNDED)
    const totalReturned = await tx.return.aggregate({
      where: { saleId: sale.id },
      _sum: { refundAmount: true },
    });
    const saleStatus = Number(totalReturned._sum.refundAmount) >= Number(sale.totalAmount)
      ? 'REFUNDED'
      : 'PARTIALLY_REFUNDED';

    await tx.sale.update({
      where: { id: sale.id },
      data: { status: saleStatus },
    });

    // 7. Record refund payment (negative payment on the sale)
    await tx.salePayment.create({
      data: {
        saleId: sale.id,
        method: data.refundMethod,
        amount: -refundAmount,
        reference: returnNumber,
        status: 'SUCCESS',
      },
    });

    // 8. Reduce customer balance if credit sale
    if (sale.customerId && data.refundMethod === 'CREDIT') {
      await tx.customer.update({
        where: { id: sale.customerId },
        data: { outstandingBal: { decrement: refundAmount } },
      });
    }

    return ret;
  });
}

export async function getSalesForReturn(businessId, search) {
  // Search completed sales that can still be returned
  return prisma.sale.findMany({
    where: {
      businessId,
      status: { in: ['COMPLETED', 'PARTIALLY_REFUNDED'] },
      ...(search && {
        OR: [
          { receiptNumber: { contains: search, mode: 'insensitive' } },
          { customer: { name: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: {
      items: true,
      customer: { select: { name: true, phone: true } },
    },
  });
}