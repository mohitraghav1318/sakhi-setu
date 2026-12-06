import prisma from "../config/db.js";
import ApiError from "../utils/ApiError.js";
import { isNeededByExpired } from "../utils/dates.js";

// Admin-only moderation reads/writes. Owner contact details (email/phone) are fine here:
// every route is protect + restrictTo("ADMIN"). Image publicIds are still never returned.

const DAY_MS = 24 * 60 * 60 * 1000;
const NEWEST_FIRST = [{ createdAt: "desc" }, { id: "desc" }];

const page = (items, { page, limit }, total) => ({
  items,
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

// ---------- Stats ----------

// products.outOfStock = ACTIVE products marked not available (listed, but "out of stock").
// buyRequests.open counts every OPEN request, including ones past their needed-by date.
export async function getMarketplaceStats(now = new Date()) {
  const [
    sellersActive,
    sellersSuspended,
    productsActive,
    productsHidden,
    productsOutOfStock,
    inquiriesTotal,
    inquiriesNew,
    inquiriesLast7Days,
    buyRequestsOpen,
    buyRequestsClosed,
    buyers,
  ] = await prisma.$transaction([
    prisma.sellerProfile.count({ where: { status: "ACTIVE" } }),
    prisma.sellerProfile.count({ where: { status: "SUSPENDED" } }),
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.product.count({ where: { status: "HIDDEN" } }),
    prisma.product.count({ where: { status: "ACTIVE", isAvailable: false } }),
    prisma.inquiry.count(),
    prisma.inquiry.count({ where: { status: "NEW" } }),
    prisma.inquiry.count({ where: { createdAt: { gte: new Date(now.getTime() - 7 * DAY_MS) } } }),
    prisma.buyRequest.count({ where: { status: "OPEN" } }),
    prisma.buyRequest.count({ where: { status: "CLOSED" } }),
    prisma.user.count({ where: { role: "BUYER" } }),
  ]);

  return {
    sellers: { active: sellersActive, suspended: sellersSuspended },
    products: { active: productsActive, hidden: productsHidden, outOfStock: productsOutOfStock },
    inquiries: { total: inquiriesTotal, new: inquiriesNew, last7Days: inquiriesLast7Days },
    buyRequests: { open: buyRequestsOpen, closed: buyRequestsClosed },
    buyers,
  };
}

// ---------- Sellers ----------

const SELLER_SELECT = {
  id: true,
  shopName: true,
  bio: true,
  whatsappNumber: true,
  showPhone: true,
  district: true,
  state: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  user: { select: { id: true, name: true, email: true, phone: true } },
  _count: { select: { products: { where: { status: { not: "REMOVED" } } } } },
};

function toAdminSeller({ user, _count, ...seller }) {
  return { ...seller, owner: user, productCount: _count.products };
}

// `filters` is already validated by validateAdminListQuery.
export async function listSellers({ q, status, page: pageNo, limit }) {
  const where = {};
  if (status) where.status = status;
  if (q) where.shopName = { contains: q, mode: "insensitive" };

  const [total, items] = await prisma.$transaction([
    prisma.sellerProfile.count({ where }),
    prisma.sellerProfile.findMany({
      where,
      orderBy: NEWEST_FIRST,
      skip: (pageNo - 1) * limit,
      take: limit,
      select: SELLER_SELECT,
    }),
  ]);
  return page(items.map(toAdminSeller), { page: pageNo, limit }, total);
}

export async function setSellerStatus(sellerId, status) {
  const existing = await prisma.sellerProfile.findUnique({ where: { id: sellerId }, select: { id: true } });
  if (!existing) throw new ApiError(404, "Seller not found.");
  const seller = await prisma.sellerProfile.update({
    where: { id: sellerId },
    data: { status },
    select: SELLER_SELECT,
  });
  return toAdminSeller(seller);
}

// ---------- Products ----------

const PRODUCT_SELECT = {
  id: true,
  title: true,
  category: true,
  price: true,
  unit: true,
  minOrderQty: true,
  isAvailable: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  images: { orderBy: { order: "asc" }, take: 1, select: { id: true, url: true } },
  seller: { select: { id: true, shopName: true, status: true } },
};

function toAdminProduct({ images, ...product }) {
  return { ...product, image: images[0] ?? null };
}

// REMOVED products are never listed and cannot be changed here (404), like on the seller side.
export async function listProducts({ q, status, category, page: pageNo, limit }) {
  const where = { status: status || { not: "REMOVED" } };
  if (category) where.category = category;
  if (q) where.title = { contains: q, mode: "insensitive" };

  const [total, items] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: NEWEST_FIRST,
      skip: (pageNo - 1) * limit,
      take: limit,
      select: PRODUCT_SELECT,
    }),
  ]);
  return page(items.map(toAdminProduct), { page: pageNo, limit }, total);
}

export async function setProductStatus(productId, status) {
  const existing = await prisma.product.findFirst({
    where: { id: productId, status: { not: "REMOVED" } },
    select: { id: true },
  });
  if (!existing) throw new ApiError(404, "Product not found.");
  const product = await prisma.product.update({
    where: { id: productId },
    data: { status },
    select: PRODUCT_SELECT,
  });
  return toAdminProduct(product);
}

// ---------- Buy requests ----------

const BUY_REQUEST_SELECT = {
  id: true,
  title: true,
  description: true,
  category: true,
  quantity: true,
  unit: true,
  district: true,
  state: true,
  neededBy: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  buyer: { select: { name: true, email: true, phone: true } },
};

// `isExpired`: past its needed-by date (Asia/Kolkata), i.e. not on the public board even if OPEN.
const toAdminBuyRequest = (request, now = new Date()) => ({
  ...request,
  isExpired: isNeededByExpired(request.neededBy, now),
});

export async function listBuyRequests({ q, status, page: pageNo, limit }) {
  const where = {};
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, items] = await prisma.$transaction([
    prisma.buyRequest.count({ where }),
    prisma.buyRequest.findMany({
      where,
      orderBy: NEWEST_FIRST,
      skip: (pageNo - 1) * limit,
      take: limit,
      select: BUY_REQUEST_SELECT,
    }),
  ]);
  const now = new Date();
  return page(items.map((r) => toAdminBuyRequest(r, now)), { page: pageNo, limit }, total);
}

// The admin may close or reopen any request. The buyer's 20-OPEN cap is not applied to the admin.
export async function setBuyRequestStatus(requestId, status) {
  const existing = await prisma.buyRequest.findUnique({ where: { id: requestId }, select: { id: true } });
  if (!existing) throw new ApiError(404, "Request not found.");
  const request = await prisma.buyRequest.update({
    where: { id: requestId },
    data: { status },
    select: BUY_REQUEST_SELECT,
  });
  return toAdminBuyRequest(request);
}
