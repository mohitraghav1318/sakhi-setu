import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  parseNeededBy,
  toPositiveInt,
  validateBuyRequestInput,
  validateBuyRequestQuery,
  validateBuyRequestStatus,
} from "../utils/validators.js";
import {
  createBuyRequest,
  getBuyRequestForViewer,
  listBoard,
  listLatestPublic,
  listMyBuyRequests,
  updateMyBuyRequestStatus,
} from "../services/buyRequest.service.js";

function parseRequestId(value) {
  const id = toPositiveInt(value);
  if (id === null) throw new ApiError(400, "Invalid request id.");
  return id;
}

function assertValid(errors) {
  if (errors.length > 0) throw new ApiError(400, "Validation failed", errors);
}

const trimmedOrUndefined = (value) => (typeof value === "string" && value.trim() ? value.trim() : undefined);
const bodyOf = (req) => (req.body && typeof req.body === "object" ? req.body : {});

export const postBuyRequest = asyncHandler(async (req, res) => {
  const body = bodyOf(req);
  assertValid(validateBuyRequestInput(body));

  const request = await createBuyRequest(req.user, {
    title: body.title.trim(),
    description: body.description.trim(),
    category: body.category,
    quantity: body.quantity,
    unit: body.unit,
    district: trimmedOrUndefined(body.district),
    state: trimmedOrUndefined(body.state),
    neededBy: trimmedOrUndefined(body.neededBy) ? parseNeededBy(body.neededBy) : null,
  });
  return res.status(201).json({ success: true, data: request });
});

export const listMine = asyncHandler(async (req, res) => {
  const requests = await listMyBuyRequests(req.user.id);
  return res.status(200).json({ success: true, data: requests });
});

export const patchBuyRequest = asyncHandler(async (req, res) => {
  const requestId = parseRequestId(req.params.requestId);
  const { status } = bodyOf(req);
  assertValid(validateBuyRequestStatus(status));
  const request = await updateMyBuyRequestStatus(req.user.id, requestId, status);
  return res.status(200).json({ success: true, data: request });
});

export const listBuyRequestBoard = asyncHandler(async (req, res) => {
  assertValid(validateBuyRequestQuery(req.query));
  const { q, category, state, district, page, limit } = req.query;
  const result = await listBoard({
    q: trimmedOrUndefined(q),
    category: category || undefined,
    state: trimmedOrUndefined(state),
    district: trimmedOrUndefined(district),
    page: toPositiveInt(page) ?? 1,
    limit: toPositiveInt(limit) ?? 12,
  });
  return res.status(200).json({ success: true, data: result });
});

export const getBuyRequest = asyncHandler(async (req, res) => {
  const requestId = parseRequestId(req.params.requestId);
  const request = await getBuyRequestForViewer(requestId, req.user);
  return res.status(200).json({ success: true, data: request });
});

// Public, no auth: home-page teaser. Never includes buyer name or phone.
export const listLatestBuyRequests = asyncHandler(async (req, res) => {
  const items = await listLatestPublic(toPositiveInt(req.query.limit) ?? 4);
  return res.status(200).json({ success: true, data: items });
});
