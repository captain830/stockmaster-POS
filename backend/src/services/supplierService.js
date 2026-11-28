import { prisma } from '../config/prisma.js';
import { notFound, badRequest } from '../utils/httpError.js';

export async function listSuppliers(businessId) {
  return prisma.supplier.findMany({
    where: { businessId },
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true, purchases: true } } },
  });
}

export async function getSupplier(businessId, id) {
  const s = await prisma.supplier.findFirst({ where: { id, businessId } });
  if (!s) throw notFound('Supplier not found');
  return s;
}

export async function createSupplier(businessId, data) {
  return prisma.supplier.create({
    data: {
      businessId,
      name: data.name,
      contactPerson: data.contactPerson || null,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      kraPin: data.kraPin || null,
      notes: data.notes || null,
    },
  });
}

export async function updateSupplier(businessId, id, data) {
  await getSupplier(businessId, id);
  return prisma.supplier.update({
    where: { id },
    data: {
      name: data.name,
      contactPerson: data.contactPerson || null,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      kraPin: data.kraPin || null,
      notes: data.notes || null,
      isActive: data.isActive ?? true,
    },
  });
}

export async function deleteSupplier(businessId, id) {
  await getSupplier(businessId, id);
  const count = await prisma.purchase.count({ where: { supplierId: id } });
  if (count > 0) throw badRequest('Supplier has purchase records — cannot delete');
  await prisma.supplier.delete({ where: { id } });
  return { message: 'Deleted' };
}