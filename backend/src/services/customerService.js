import { prisma } from '../config/prisma.js';
import { badRequest, notFound } from '../utils/httpError.js';

export async function listCustomers(businessId, query = {}) {
  const { search, category, page = 1, limit = 20 } = query;
  const where = { businessId };
  if (category) where.category = category;
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { phone: { contains: search } },
      { email: { contains: search } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where, skip, take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { sales: true } },
      },
    }),
    prisma.customer.count({ where }),
  ]);

  return {
    items, total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)) || 1,
  };
}

export async function getCustomer(businessId, id) {
  const customer = await prisma.customer.findFirst({
    where: { id, businessId },
    include: {
      sales: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { id: true, receiptNumber: true, totalAmount: true, status: true, createdAt: true },
      },
    },
  });
  if (!customer) throw notFound('Customer not found');
  return customer;
}

export async function createCustomer(businessId, data) {
  return prisma.customer.create({
    data: {
      businessId,
      name: data.name,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      category: data.category || 'WALK_IN',
      creditLimit: data.creditLimit || 0,
      notes: data.notes || null,
    },
  });
}

export async function updateCustomer(businessId, id, data) {
  await getCustomer(businessId, id);
  return prisma.customer.update({
    where: { id },
    data: {
      name: data.name,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      category: data.category,
      creditLimit: data.creditLimit || 0,
      notes: data.notes || null,
      isActive: data.isActive ?? true,
    },
  });
}

export async function deleteCustomer(businessId, id) {
  await getCustomer(businessId, id);
  const salesCount = await prisma.sale.count({ where: { customerId: id } });
  if (salesCount > 0) throw badRequest('Cannot delete — customer has sale history');
  await prisma.customer.delete({ where: { id } });
  return { message: 'Deleted' };
}