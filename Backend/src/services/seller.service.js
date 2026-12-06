import prisma from "../config/db.js";
import ApiError from "../utils/ApiError.js";
import { normalizeWhatsappNumber } from "../utils/validators.js";
import { countNewInquiries } from "./inquiry.service.js";

const SUSPENDED_MESSAGE =
  "Your shop is suspended. You can view your shop but cannot add or change products right now.";

const trimOrNull = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

// Builds the Prisma data object from an already-validated body. Unsent fields stay undefined.
function toProfileData({ shopName, bio, whatsappNumber, showPhone, district, state }) {
  return {
    shopName: shopName !== undefined ? shopName.trim() : undefined,
    bio: bio !== undefined ? trimOrNull(bio) : undefined,
    whatsappNumber: whatsappNumber !== undefined ? normalizeWhatsappNumber(whatsappNumber) : undefined,
    showPhone,
    district: district !== undefined ? district.trim() : undefined,
    state: state !== undefined ? state.trim() : undefined,
  };
}

// Loads the caller's seller profile. 404 if not onboarded; 403 if `active` is required and it is suspended.
export async function getSellerForUser(userId, { requireActive = false } = {}) {
  const seller = await prisma.sellerProfile.findUnique({ where: { userId } });
  if (!seller) {
    throw new ApiError(404, "You have not set up your shop yet.");
  }
  if (requireActive && seller.status !== "ACTIVE") {
    throw new ApiError(403, SUSPENDED_MESSAGE);
  }
  return seller;
}

export async function createSellerProfile(user, body) {
  const existing = await prisma.sellerProfile.findUnique({ where: { userId: user.id } });
  if (existing) {
    throw new ApiError(409, "You already have a shop.");
  }

  const data = toProfileData(body);
  try {
    return await prisma.sellerProfile.create({
      data: {
        ...data,
        showPhone: data.showPhone ?? true,
        district: data.district ?? user.district,
        state: data.state ?? user.state,
        userId: user.id,
      },
    });
  } catch (err) {
    if (err?.code === "P2002") throw new ApiError(409, "You already have a shop.");
    throw err;
  }
}

// Own profile + counts of non-removed products + NEW inquiries (UI badge), or null if not onboarded.
export async function getMySellerProfile(userId) {
  const seller = await prisma.sellerProfile.findUnique({ where: { userId } });
  if (!seller) return null;

  const [groups, newInquiryCount] = await Promise.all([
    prisma.product.groupBy({
      by: ["status"],
      where: { sellerId: seller.id, status: { not: "REMOVED" } },
      _count: { _all: true },
    }),
    countNewInquiries(seller.id),
  ]);
  const productCounts = { ACTIVE: 0, HIDDEN: 0, total: 0 };
  for (const group of groups) {
    productCounts[group.status] = group._count._all;
    productCounts.total += group._count._all;
  }

  return { ...seller, productCounts, newInquiryCount };
}

export async function updateMySellerProfile(userId, body) {
  const seller = await getSellerForUser(userId, { requireActive: true });
  return prisma.sellerProfile.update({
    where: { id: seller.id },
    data: toProfileData(body),
  });
}
