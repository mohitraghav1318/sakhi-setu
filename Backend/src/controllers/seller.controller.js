import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { validateProductInput, validateSellerProfileInput } from "../utils/validators.js";
import {
  createSellerProfile,
  getMySellerProfile,
  getSellerForUser,
  updateMySellerProfile,
} from "../services/seller.service.js";
import {
  addProductImages,
  createProduct,
  getSellerProduct,
  listSellerProducts,
  removeProduct,
  removeProductImage,
  updateProduct,
} from "../services/product.service.js";

function parseId(value, label) {
  const id = Number(value);
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(id) || id < 1) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
  return id;
}

function assertValid(errors) {
  if (errors.length > 0) {
    throw new ApiError(400, "Validation failed", errors);
  }
}

function assertNotEmpty(body) {
  if (!body || typeof body !== "object" || Object.keys(body).length === 0) {
    throw new ApiError(400, "Nothing to update.");
  }
}

// ---------- Seller profile ----------

export const createProfile = asyncHandler(async (req, res) => {
  assertValid(validateSellerProfileInput(req.body));
  const seller = await createSellerProfile(req.user, req.body);
  return res.status(201).json({ success: true, data: seller });
});

export const getMyProfile = asyncHandler(async (req, res) => {
  const seller = await getMySellerProfile(req.user.id);
  return res.status(200).json({ success: true, data: seller });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  assertNotEmpty(req.body);
  assertValid(validateSellerProfileInput(req.body, { partial: true }));
  const seller = await updateMySellerProfile(req.user.id, req.body);
  return res.status(200).json({ success: true, data: seller });
});

// ---------- My products ----------

export const listMyProducts = asyncHandler(async (req, res) => {
  const seller = await getSellerForUser(req.user.id);
  const products = await listSellerProducts(seller.id);
  return res.status(200).json({ success: true, data: products });
});

export const getMyProduct = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, "product id");
  const seller = await getSellerForUser(req.user.id);
  const product = await getSellerProduct(seller.id, productId);
  return res.status(200).json({ success: true, data: product });
});

export const createMyProduct = asyncHandler(async (req, res) => {
  const seller = await getSellerForUser(req.user.id, { requireActive: true });
  assertValid(validateProductInput(req.body));
  const product = await createProduct(seller.id, req.body);
  return res.status(201).json({ success: true, data: product });
});

export const updateMyProduct = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, "product id");
  const seller = await getSellerForUser(req.user.id, { requireActive: true });
  assertNotEmpty(req.body);
  assertValid(validateProductInput(req.body, { partial: true }));
  const product = await updateProduct(seller.id, productId, req.body);
  return res.status(200).json({ success: true, data: product });
});

export const deleteMyProduct = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, "product id");
  const seller = await getSellerForUser(req.user.id, { requireActive: true });
  const product = await removeProduct(seller.id, productId);
  return res.status(200).json({ success: true, data: product });
});

// ---------- Product images ----------

export const uploadMyProductImages = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, "product id");
  const seller = await getSellerForUser(req.user.id, { requireActive: true });
  const images = await addProductImages(seller.id, productId, req.files);
  return res.status(201).json({ success: true, data: images });
});

export const deleteMyProductImage = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, "product id");
  const imageId = parseId(req.params.imageId, "image id");
  const seller = await getSellerForUser(req.user.id, { requireActive: true });
  const images = await removeProductImage(seller.id, productId, imageId);
  return res.status(200).json({ success: true, data: images });
});
