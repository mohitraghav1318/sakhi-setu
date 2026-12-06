import crypto from "node:crypto";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  normalizeWhatsappNumber,
  toPositiveInt,
  validateInquiryInput,
  validateMarketplaceQuery,
} from "../utils/validators.js";
import {
  createInquiry,
  getPublicProduct,
  getPublicShop,
  listPublicCategoryCounts,
  listPublicProducts,
} from "../services/marketplace.service.js";

function parseId(value, label) {
  const id = toPositiveInt(value);
  if (id === null) throw new ApiError(400, `Invalid ${label}.`);
  return id;
}

function assertValid(errors) {
  if (errors.length > 0) throw new ApiError(400, "Validation failed", errors);
}

const trimmedOrUndefined = (value) => (typeof value === "string" && value.trim() ? value.trim() : undefined);

export const listProducts = asyncHandler(async (req, res) => {
  assertValid(validateMarketplaceQuery(req.query));
  const { q, category, state, district, sort, page, limit } = req.query;
  const result = await listPublicProducts({
    q: trimmedOrUndefined(q),
    category: category || undefined,
    state: trimmedOrUndefined(state),
    district: trimmedOrUndefined(district),
    sort: sort || "newest",
    page: toPositiveInt(page) ?? 1,
    limit: toPositiveInt(limit) ?? 12,
  });
  return res.status(200).json({ success: true, data: result });
});

export const getProduct = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, "product id");
  const product = await getPublicProduct(productId);
  return res.status(200).json({ success: true, data: product });
});

export const getShop = asyncHandler(async (req, res) => {
  const sellerId = parseId(req.params.sellerId, "shop id");
  const shop = await getPublicShop(sellerId);
  return res.status(200).json({ success: true, data: shop });
});

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await listPublicCategoryCounts();
  return res.status(200).json({ success: true, data: categories });
});

export const postInquiry = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};

  // Honeypot: a hidden field only bots fill. Answer like a success, save nothing.
  if (body.website !== undefined && body.website !== null && String(body.website).trim() !== "") {
    return res.status(201).json({
      success: true,
      data: { id: crypto.randomInt(1000, 100000), createdAt: new Date().toISOString() },
    });
  }

  assertValid(validateInquiryInput(body));
  const inquiry = await createInquiry({
    productId: toPositiveInt(body.productId) ?? undefined,
    sellerId: toPositiveInt(body.sellerId) ?? undefined,
    buyerName: body.buyerName.trim(),
    buyerPhone: normalizeWhatsappNumber(body.buyerPhone),
    message: body.message.trim(),
  });
  return res.status(201).json({ success: true, data: inquiry });
});
