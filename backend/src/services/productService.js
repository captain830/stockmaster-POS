import { prisma } from '../config/prisma.js';
import { badRequest, notFound } from '../utils/httpError.js';


export async function listProducts(businessId, branchId, query = {}) {
  const {
    search,
    categoryId,
    page = 1,
    limit = 20,
    active,
  } = query;

  const where = { businessId };

  if (categoryId) {
    where.categoryId = categoryId;
  }

  if (active === 'true') {
    where.isActive = true;
  }

  if (active === 'false') {
    where.isActive = false;
  }

  // Search product name, SKU, barcode and brand
  const searchTerm = String(search || '').trim();

  if (searchTerm) {
    where.OR = [
      {
        name: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      },
      {
        sku: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      },
      {
        barcode: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      },
      {
        brand: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      },
    ];
  }

  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNumber - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { name: 'asc' },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            colorHex: true,
          },
        },
        supplier: {
          select: {
            id: true,
            name: true,
          },
        },
        stock: branchId
          ? {
              where: { branchId },
              select: { quantity: true },
            }
          : false,
      },
    }),

    prisma.product.count({ where }),
  ]);

  return {
    items: items.map((p) => ({
      ...p,
      currentStock: Number(p.stock?.[0]?.quantity ?? 0),
    })),
    total,
    page: pageNumber,
    pageSize,
    totalPages: Math.ceil(total / pageSize) || 1,
  };
}


export async function getProduct(businessId, id) {
  const product = await prisma.product.findFirst({
    where: { id, businessId },
    include: {
      category: true,
      supplier: true,
      stock: true,
      unitConversions: true,
    },
  });
  if (!product) throw notFound('Product not found');
  return product;
}

export async function createProduct(businessId, branchId, userId, data) {
  const dupe = await prisma.product.findFirst({
    where: { businessId, sku: data.sku },
  });
  if (dupe) throw badRequest('SKU already exists');

  if (data.barcode) {
    const dupeBar = await prisma.product.findFirst({
      where: { businessId, barcode: data.barcode },
    });
    if (dupeBar) throw badRequest('Barcode already exists');
  }

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        businessId,
        categoryId: data.categoryId || null,
        supplierId: data.supplierId || null,
        name: data.name,
        sku: data.sku,
        barcode: data.barcode || null,
        image: data.image || null,
        description: data.description || null,
        brand: data.brand || null,
        costPrice: data.costPrice,
        retailPrice: data.retailPrice,
        wholesalePrice: data.wholesalePrice ?? null,
        taxRate: data.taxRate ?? 0,
        minStock: data.minStock ?? 5,
        maxStock: data.maxStock ?? 1000,
        reorderLevel: data.reorderLevel ?? 10,
        trackExpiry: data.trackExpiry ?? false,
        trackBatches: data.trackBatches ?? false,
        isWeighed: data.isWeighed ?? false,
        baseUnit: data.baseUnit ?? 'PCS',
      },
    });

    if (data.openingStock && data.openingStock > 0) {
      await tx.stock.create({
        data: {
          businessId,
          branchId,
          productId: product.id,
          quantity: data.openingStock,
        },
      });
      await tx.stockMovement.create({
        data: {
          businessId,
          branchId,
          productId: product.id,
          userId,
          type: 'IN',
          quantity: data.openingStock,
          balanceAfter: data.openingStock,
          reason: 'Opening stock',
        },
      });
    } else {
      await tx.stock.create({
        data: { businessId, branchId, productId: product.id, quantity: 0 },
      });
    }

    return product;
  });
}

export async function updateProduct(businessId, id, data) {
  const existing = await getProduct(businessId, id);
  if (data.sku && data.sku !== existing.sku) {
    const dupe = await prisma.product.findFirst({
      where: { businessId, sku: data.sku, id: { not: id } },
    });
    if (dupe) throw badRequest('SKU already exists');
  }
  if (data.barcode && data.barcode !== existing.barcode) {
    const dupe = await prisma.product.findFirst({
      where: { businessId, barcode: data.barcode, id: { not: id } },
    });
    if (dupe) throw badRequest('Barcode already exists');
  }

  return prisma.product.update({
    where: { id },
    data: {
      categoryId: data.categoryId || null,
      supplierId: data.supplierId || null,
      name: data.name,
      sku: data.sku,
      barcode: data.barcode || null,
      image: data.image || null,
      description: data.description || null,
      brand: data.brand || null,
      costPrice: data.costPrice,
      retailPrice: data.retailPrice,
      wholesalePrice: data.wholesalePrice ?? null,
      taxRate: data.taxRate ?? 0,
      minStock: data.minStock ?? 5,
      maxStock: data.maxStock ?? 1000,
      reorderLevel: data.reorderLevel ?? 10,
      trackExpiry: data.trackExpiry ?? false,
      trackBatches: data.trackBatches ?? false,
      isWeighed: data.isWeighed ?? false,
      baseUnit: data.baseUnit ?? 'PCS',
      isActive: data.isActive ?? true,
    },
  });
}

export async function deleteProduct(businessId, id) {
  await getProduct(businessId, id);
  const sold = await prisma.saleItem.count({ where: { productId: id } });
  if (sold > 0) throw badRequest('Product has sales — cannot delete, deactivate instead');
  await prisma.product.delete({ where: { id } });
  return { message: 'Deleted' };
}

export async function adjustStock(businessId, branchId, userId, data) {
  const product = await prisma.product.findFirst({
    where: { id: data.productId, businessId },
  });
  if (!product) throw notFound('Product not found');

  return prisma.$transaction(async (tx) => {
    const stock = await tx.stock.upsert({
      where: { branchId_productId: { branchId, productId: data.productId } },
      create: { businessId, branchId, productId: data.productId, quantity: 0 },
      update: {},
    });

    let delta = 0;
    if (data.type === 'IN') delta = data.quantity;
    else if (data.type === 'OUT' || data.type === 'DAMAGE' || data.type === 'EXPIRY')
      delta = -Math.abs(data.quantity);
    else if (data.type === 'ADJUSTMENT') delta = data.quantity;

    const newQty = Number(stock.quantity) + delta;
    if (newQty < 0) throw badRequest('Stock cannot go negative');

    await tx.stock.update({
      where: { id: stock.id },
      data: { quantity: newQty },
    });

    await tx.stockMovement.create({
      data: {
        businessId,
        branchId,
        productId: data.productId,
        userId,
        type: data.type,
        quantity: delta,
        balanceAfter: newQty,
        reason: data.reason || `Stock ${data.type.toLowerCase()}`,
      },
    });

    return { newQuantity: newQty };
  });
}

export async function getStockMovements(businessId, query = {}) {
  const { productId, branchId, type, page = 1, limit = 50 } = query;
  const where = { businessId };
  if (productId) where.productId = productId;
  if (branchId) where.branchId = branchId;
  if (type) where.type = type;

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true, sku: true } },
        user: { select: { fullName: true } },
      },
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return { items, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) || 1 };
}