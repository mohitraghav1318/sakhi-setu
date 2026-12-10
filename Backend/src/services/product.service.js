import prisma from "../config/db.js";
import ApiError from "../utils/ApiError.js";
import { MAX_IMAGES } from "../middleware/uploadImages.js";
import { deleteImage, uploadImage } from "./upload.service.js";

const IMAGE_SELECT = { id: true, url: true, order: true };
const PRODUCT_INCLUDE = { images: { orderBy: { order: "asc" }, select: IMAGE_SELECT } };

function toProductData({ title, description, category, price, unit, minOrderQty, isAvailable, status, aiAssisted }) {
  return {
    title: title !== undefined ? title.trim() : undefined,
    description: description !== undefined ? description.trim() : undefined,
    category,
    price,
    unit,
    minOrderQty,
    isAvailable,
    status,
    aiAssisted,
  };
}

// A seller's own non-removed product; anyone else's (or a removed one) is a 404 so IDs don't leak.
async function findOwnProduct(sellerId, productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, sellerId, status: { not: "REMOVED" } },
    include: PRODUCT_INCLUDE,
  });
  if (!product) {
    throw new ApiError(404, "Product not found.");
  }
  return product;
}

export function listSellerProducts(sellerId) {
  return prisma.product.findMany({
    where: { sellerId, status: { not: "REMOVED" } },
    orderBy: { createdAt: "desc" },
    include: PRODUCT_INCLUDE,
  });
}

export const getSellerProduct = findOwnProduct;

export function createProduct(sellerId, body) {
  return prisma.product.create({
    data: { ...toProductData(body), sellerId },
    include: PRODUCT_INCLUDE,
  });
}

export async function updateProduct(sellerId, productId, body) {
  await findOwnProduct(sellerId, productId);
  return prisma.product.update({
    where: { id: productId },
    data: toProductData(body),
    include: PRODUCT_INCLUDE,
  });
}

// Soft delete: images and inquiries are kept.
export async function removeProduct(sellerId, productId) {
  await findOwnProduct(sellerId, productId);
  return prisma.product.update({
    where: { id: productId },
    data: { status: "REMOVED" },
    select: { id: true, status: true },
  });
}

async function deleteUploaded(uploaded) {
  await Promise.all(uploaded.map(({ publicId }) => deleteImage(publicId)));
}

export async function addProductImages(sellerId, productId, files) {
  if (!files || files.length === 0) {
    throw new ApiError(400, "Select at least one image to upload.");
  }

  const product = await findOwnProduct(sellerId, productId);
  const remaining = MAX_IMAGES - product.images.length;
  // Checked before anything is sent to Cloudinary.
  if (files.length > remaining) {
    throw new ApiError(
      400,
      `A product can have at most ${MAX_IMAGES} images. This product has ${product.images.length}, so you can add ${remaining} more.`
    );
  }

  const results = await Promise.allSettled(files.map((file) => uploadImage(file.buffer)));
  const uploaded = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
  const failed = results.find((r) => r.status === "rejected");
  if (failed) {
    await deleteUploaded(uploaded);
    throw failed.reason;
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Re-check inside the transaction so concurrent uploads can't exceed the cap.
      const existing = await tx.productImage.findMany({
        where: { productId },
        select: { order: true },
      });
      if (existing.length + uploaded.length > MAX_IMAGES) {
        throw new ApiError(400, `A product can have at most ${MAX_IMAGES} images.`);
      }
      const start = existing.reduce((max, img) => Math.max(max, img.order + 1), 0);
      await tx.productImage.createMany({
        data: uploaded.map(({ url, publicId }, i) => ({ productId, url, publicId, order: start + i })),
      });
    });
  } catch (err) {
    await deleteUploaded(uploaded);
    throw err;
  }

  return prisma.productImage.findMany({
    where: { productId },
    orderBy: { order: "asc" },
    select: IMAGE_SELECT,
  });
}

export async function removeProductImage(sellerId, productId, imageId) {
  await findOwnProduct(sellerId, productId);
  const image = await prisma.productImage.findFirst({ where: { id: imageId, productId } });
  if (!image) {
    throw new ApiError(404, "Image not found.");
  }

  const images = await prisma.$transaction(async (tx) => {
    await tx.productImage.delete({ where: { id: imageId } });
    const rest = await tx.productImage.findMany({
      where: { productId },
      orderBy: { order: "asc" },
      select: { id: true },
    });
    for (const [order, { id }] of rest.entries()) {
      await tx.productImage.update({ where: { id }, data: { order } });
    }
    return tx.productImage.findMany({
      where: { productId },
      orderBy: { order: "asc" },
      select: IMAGE_SELECT,
    });
  });

  // After the row is gone; deleteImage logs failures and never throws.
  await deleteImage(image.publicId);
  return images;
}
