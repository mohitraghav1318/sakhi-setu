import prisma from "../config/db.js";
import ApiError from "../utils/ApiError.js";
import { BUY_REQUEST_MAX_OPEN } from "../utils/validators.js";
import { startOfTodayIndia } from "../utils/dates.js";

// Explicit allow-lists. The buyer block is ONLY name + phone (never email, id or other User fields),
// and only the board routes (SHG_MEMBER / ADMIN viewers) use it.
const OWN_SELECT = {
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
};

const BOARD_SELECT = { ...OWN_SELECT, buyer: { select: { name: true, phone: true } } };

const ORDER_BY = [{ createdAt: "desc" }, { id: "desc" }];

// Board visibility: OPEN, and neededBy unset or not before today (Asia/Kolkata calendar day).
// Used by both the board list and the detail check.
function boardWhere(now = new Date()) {
  return {
    status: "OPEN",
    OR: [{ neededBy: null }, { neededBy: { gte: startOfTodayIndia(now) } }],
  };
}

const NOT_FOUND = "Request not found.";

async function assertOpenSlot(buyerId) {
  const openCount = await prisma.buyRequest.count({ where: { buyerId, status: "OPEN" } });
  if (openCount >= BUY_REQUEST_MAX_OPEN) {
    throw new ApiError(
      400,
      `You already have ${BUY_REQUEST_MAX_OPEN} open requests. Close one before posting or reopening another.`
    );
  }
}

// `data` is already validated and normalised by the controller.
export async function createBuyRequest(buyer, data) {
  await assertOpenSlot(buyer.id);
  return prisma.buyRequest.create({
    data: {
      ...data,
      district: data.district ?? buyer.district,
      state: data.state ?? buyer.state,
      buyerId: buyer.id,
    },
    select: OWN_SELECT,
  });
}

export async function listMyBuyRequests(buyerId) {
  return prisma.buyRequest.findMany({ where: { buyerId }, orderBy: ORDER_BY, select: OWN_SELECT });
}

export async function updateMyBuyRequestStatus(buyerId, requestId, status) {
  const existing = await prisma.buyRequest.findFirst({
    where: { id: requestId, buyerId },
    select: { id: true, status: true },
  });
  if (!existing) throw new ApiError(404, NOT_FOUND);

  if (status === "OPEN" && existing.status !== "OPEN") await assertOpenSlot(buyerId);

  return prisma.buyRequest.update({ where: { id: requestId }, data: { status }, select: OWN_SELECT });
}

// `filters` is already validated by validateBuyRequestQuery.
export async function listBoard({ q, category, state, district, page, limit }) {
  const where = { ...boardWhere() };
  const and = [];
  if (category) where.category = category;
  if (state) where.state = { equals: state, mode: "insensitive" };
  if (district) where.district = { contains: district, mode: "insensitive" };
  if (q) {
    and.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (and.length) where.AND = and;

  const [total, items] = await prisma.$transaction([
    prisma.buyRequest.count({ where }),
    prisma.buyRequest.findMany({
      where,
      orderBy: ORDER_BY,
      skip: (page - 1) * limit,
      take: limit,
      select: BOARD_SELECT,
    }),
  ]);

  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

// Public home-page teaser: newest board requests WITHOUT any buyer data
// (no name, no phone, no ids beyond the request id). Limit is capped at 8.
const TEASER_SELECT = {
  id: true,
  title: true,
  category: true,
  quantity: true,
  unit: true,
  district: true,
  state: true,
  neededBy: true,
  createdAt: true,
};

export async function listLatestPublic(limit = 4) {
  const take = Math.min(Math.max(Number(limit) || 4, 1), 8);
  return prisma.buyRequest.findMany({ where: boardWhere(), orderBy: ORDER_BY, take, select: TEASER_SELECT });
}

// Owner BUYER: own request in any status, without the buyer block.
// SHG_MEMBER / ADMIN: only if it is on the board (OPEN, not expired), with the buyer block.
export async function getBuyRequestForViewer(requestId, user) {
  if (user.role === "BUYER") {
    const own = await prisma.buyRequest.findFirst({
      where: { id: requestId, buyerId: user.id },
      select: OWN_SELECT,
    });
    if (!own) throw new ApiError(404, NOT_FOUND);
    return own;
  }

  const request = await prisma.buyRequest.findFirst({
    where: { id: requestId, ...boardWhere() },
    select: BOARD_SELECT,
  });
  if (!request) throw new ApiError(404, NOT_FOUND);
  return request;
}
