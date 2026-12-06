import prisma from "../config/db.js";
import ApiError from "../utils/ApiError.js";

// Seller inbox. Reads/updates are allowed even when the shop is SUSPENDED (callers don't require active).
const INBOX_SELECT = {
  id: true,
  buyerName: true,
  buyerPhone: true,
  message: true,
  status: true,
  createdAt: true,
  product: {
    select: {
      id: true,
      title: true,
      images: { orderBy: { order: "asc" }, take: 1, select: { url: true } },
    },
  },
};

function toInboxItem({ product, ...inquiry }) {
  return {
    ...inquiry,
    product: product
      ? { id: product.id, title: product.title, firstImageUrl: product.images[0]?.url ?? null }
      : null,
  };
}

export async function listSellerInquiries(sellerId, status) {
  const inquiries = await prisma.inquiry.findMany({
    where: { sellerId, ...(status ? { status } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: INBOX_SELECT,
  });
  return inquiries.map(toInboxItem);
}

export async function updateSellerInquiryStatus(sellerId, inquiryId, status) {
  // Someone else's inquiry is a 404 so IDs don't leak.
  const { count } = await prisma.inquiry.updateMany({
    where: { id: inquiryId, sellerId },
    data: { status },
  });
  if (count === 0) {
    throw new ApiError(404, "Inquiry not found.");
  }
  const inquiry = await prisma.inquiry.findUnique({ where: { id: inquiryId }, select: INBOX_SELECT });
  return toInboxItem(inquiry);
}

export function countNewInquiries(sellerId) {
  return prisma.inquiry.count({ where: { sellerId, status: "NEW" } });
}
