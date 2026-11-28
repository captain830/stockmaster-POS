import { prisma } from '../config/prisma.js';
import { badRequest, notFound } from '../utils/httpError.js';

export async function listCategories(businessId) {
  return prisma.category.findMany({
    where: { businessId },
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });
}

export async function getCategory(businessId, id) {
  const cat = await prisma.category.findFirst({ where: { id, businessId } });
  if (!cat) throw notFound('Category not found');
  return cat;
}

export async function createCategory(businessId, data) {
  const dupe = await prisma.category.findFirst({
    where: { businessId, name: data.name },
  });
  if (dupe) throw badRequest('Category with that name already exists');
  return prisma.category.create({
    data: {
      businessId,
      name: data.name,
      description: data.description || null,
      colorHex: data.colorHex || '#3B82F6',
    },
  });
}

export async function updateCategory(businessId, id, data) {
  await getCategory(businessId, id);
  return prisma.category.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description || null,
      colorHex: data.colorHex || '#3B82F6',
      isActive: data.isActive ?? true,
    },
  });
}

export async function deleteCategory(businessId, id) {
  await getCategory(businessId, id);
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) {
    throw badRequest(`Cannot delete — ${count} product(s) use this category`);
  }
  await prisma.category.delete({ where: { id } });
  return { message: 'Deleted' };
}