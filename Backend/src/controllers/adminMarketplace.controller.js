import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  ADMIN_PRODUCT_LIST_STATUSES,
  ADMIN_PRODUCT_STATUSES,
  BUY_REQUEST_STATUSES,
  SELLER_STATUSES,
  toPositiveInt,
  validateAdminListQuery,
  validateStatusValue,
} from "../utils/validators.js";
import {
  getMarketplaceStats,
  listBuyRequests,
  listProducts,
  listSellers,
  setBuyRequestStatus,
  setProductStatus,
  setSellerStatus,
} from "../services/adminMarketplace.service.js";
import { deleteDemoData, getDemoDataCounts } from "../services/demoData.service.js";

function parseId(value, label) {
  const id = toPositiveInt(value);
  if (id === null) throw new ApiError(400, `Invalid ${label}.`);
  return id;
}

function assertValid(errors) {
  if (errors.length > 0) throw new ApiError(400, "Validation failed", errors);
}

const trimmedOrUndefined = (value) => (typeof value === "string" && value.trim() ? value.trim() : undefined);
const bodyOf = (req) => (req.body && typeof req.body === "object" ? req.body : {});

// Validated list query -> service filters (empty strings mean "no filter").
function listFilters(query) {
  return {
    q: trimmedOrUndefined(query.q),
    status: query.status || undefined,
    category: query.category || undefined,
    page: toPositiveInt(query.page) ?? 1,
    limit: toPositiveInt(query.limit) ?? 20,
  };
}

export const getStats = asyncHandler(async (req, res) => {
  const stats = await getMarketplaceStats();
  return res.status(200).json({ success: true, data: stats });
});

export const getSellers = asyncHandler(async (req, res) => {
  assertValid(validateAdminListQuery(req.query, { statuses: SELLER_STATUSES }));
  const { category, ...filters } = listFilters(req.query);
  const result = await listSellers(filters);
  return res.status(200).json({ success: true, data: result });
});

export const patchSeller = asyncHandler(async (req, res) => {
  const sellerId = parseId(req.params.sellerId, "seller id");
  const { status } = bodyOf(req);
  assertValid(validateStatusValue(status, SELLER_STATUSES));
  const seller = await setSellerStatus(sellerId, status);
  return res.status(200).json({ success: true, data: seller });
});

export const getProducts = asyncHandler(async (req, res) => {
  assertValid(
    validateAdminListQuery(req.query, { statuses: ADMIN_PRODUCT_LIST_STATUSES, withCategory: true })
  );
  const result = await listProducts(listFilters(req.query));
  return res.status(200).json({ success: true, data: result });
});

export const patchProduct = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, "product id");
  const { status } = bodyOf(req);
  assertValid(validateStatusValue(status, ADMIN_PRODUCT_STATUSES));
  const product = await setProductStatus(productId, status);
  return res.status(200).json({ success: true, data: product });
});

export const getBuyRequests = asyncHandler(async (req, res) => {
  assertValid(validateAdminListQuery(req.query, { statuses: BUY_REQUEST_STATUSES }));
  const { category, ...filters } = listFilters(req.query);
  const result = await listBuyRequests(filters);
  return res.status(200).json({ success: true, data: result });
});

export const patchBuyRequest = asyncHandler(async (req, res) => {
  const requestId = parseId(req.params.requestId, "request id");
  const { status } = bodyOf(req);
  assertValid(validateStatusValue(status, BUY_REQUEST_STATUSES));
  const request = await setBuyRequestStatus(requestId, status);
  return res.status(200).json({ success: true, data: request });
});

// Demo data (users with an @demo-lms.in email, created by scripts/seedDemoData.js).
export const getDemoData = asyncHandler(async (req, res) => {
  const counts = await getDemoDataCounts();
  return res.status(200).json({ success: true, data: counts });
});

export const removeDemoData = asyncHandler(async (req, res) => {
  const deleted = await deleteDemoData();
  return res.status(200).json({ success: true, data: { deleted } });
});
