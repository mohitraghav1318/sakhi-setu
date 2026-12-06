import prisma from "../config/db.js";
import ApiError from "../utils/ApiError.js";

// Visibility rule for EVERY public query: product ACTIVE and its seller ACTIVE.
const PUBLIC_PRODUCT_WHERE = { status: "ACTIVE", seller: { status: "ACTIVE" } };

// Explicit allow-list: no userId, no User fields, no status.
const PUBLIC_SELLER_SELECT = {
  id: true,
  shopName: true,
  bio: true,
  district: true,
  state: true,
  showPhone: true,
  whatsappNumber: true,
  createdAt: true,
};

const IMAGE_SELECT = { id: true, url: true, order: true }; // never publicId

function productSelect({ allImages = false, withSeller = true } = {}) {
  return {
    id: true,
    title: true,
    description: true,
    category: true,
    price: true,
    unit: true,
    minOrderQty: true,
    isAvailable: true,
    createdAt: true,
    images: {
      orderBy: { order: "asc" },
      select: IMAGE_SELECT,
      ...(allImages ? {} : { take: 1 }),
    },
    ...(withSeller ? { seller: { select: PUBLIC_SELLER_SELECT } } : {}),
  };
}

// The number is withheld server-side when the seller hides it.
function toPublicSeller(seller) {
  return { ...seller, whatsappNumber: seller.showPhone ? seller.whatsappNumber : null };
}

function toPublicProduct(product) {
  return product.seller ? { ...product, seller: toPublicSeller(product.seller) } : product;
}

// Default: available first, then newest. A price sort ignores availability.
const ORDER_BY = {
  newest: [{ isAvailable: "desc" }, { createdAt: "desc" }, { id: "desc" }],
  price_asc: [{ price: "asc" }, { id: "desc" }],
  price_desc: [{ price: "desc" }, { id: "desc" }],
};

// `filters` is already validated by validateMarketplaceQuery.
export async function listPublicProducts({ q, category, state, district, sort, page, limit }) {
  const where = { ...PUBLIC_PRODUCT_WHERE };
  if (category) where.category = category;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }
  if (state || district) {
    where.seller = {
      ...PUBLIC_PRODUCT_WHERE.seller,
      ...(state ? { state: { equals: state, mode: "insensitive" } } : {}),
      ...(district ? { district: { contains: district, mode: "insensitive" } } : {}),
    };
  }

  const [total, items] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: ORDER_BY[sort],
      skip: (page - 1) * limit,
      take: limit,
      select: productSelect(),
    }),
  ]);

  return {
    items: items.map(toPublicProduct),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getPublicProduct(productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, ...PUBLIC_PRODUCT_WHERE },
    select: productSelect({ allImages: true }),
  });
  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  const moreFromShop = await prisma.product.findMany({
    where: { ...PUBLIC_PRODUCT_WHERE, sellerId: product.seller.id, id: { not: product.id } },
    orderBy: ORDER_BY.newest,
    take: 4,
    select: productSelect({ withSeller: false }),
  });

  return { ...toPublicProduct(product), moreFromShop };
}

export async function getPublicShop(sellerId) {
  const seller = await prisma.sellerProfile.findFirst({
    where: { id: sellerId, status: "ACTIVE" },
    select: PUBLIC_SELLER_SELECT,
  });
  if (!seller) {
    throw new ApiError(404, "Shop not found.");
  }

  const products = await prisma.product.findMany({
    where: { ...PUBLIC_PRODUCT_WHERE, sellerId },
    orderBy: ORDER_BY.newest,
    select: productSelect({ withSeller: false }),
  });

  return { ...toPublicSeller(seller), products };
}

export async function listPublicCategoryCounts() {
  const groups = await prisma.product.groupBy({
    by: ["category"],
    where: PUBLIC_PRODUCT_WHERE,
    _count: { _all: true },
  });
  return groups
    .map((g) => ({ category: g.category, count: g._count._all }))
    .filter((g) => g.count > 0)
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}

// ---------- Inquiries (public create) ----------

export async function createInquiry({ productId, sellerId, buyerName, buyerPhone, message }) {
  let targetSellerId = sellerId;
  if (productId) {
    const product = await prisma.product.findFirst({
      where: { id: productId, ...PUBLIC_PRODUCT_WHERE },
      select: { sellerId: true },
    });
    if (!product) throw new ApiError(404, "Product not found.");
    targetSellerId = product.sellerId;
  } else {
    const seller = await prisma.sellerProfile.findFirst({
      where: { id: sellerId, status: "ACTIVE" },
      select: { id: true },
    });
    if (!seller) throw new ApiError(404, "Shop not found.");
  }

  return prisma.inquiry.create({
    data: {
      sellerId: targetSellerId,
      productId: productId ?? null,
      buyerName,
      buyerPhone,
      message,
    },
    select: { id: true, createdAt: true },
  });
}
