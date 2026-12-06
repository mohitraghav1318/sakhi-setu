import ApiError from "../utils/ApiError.js";
import { getCloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";

export const DEFAULT_IMAGE_FOLDER = "lms/products";

// Keep images small for rural mobile data: cap at 1200px, let Cloudinary pick quality.
const INCOMING_TRANSFORMATION = { width: 1200, height: 1200, crop: "limit", quality: "auto" };

function assertConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(503, "Image upload is not configured.");
  }
}

export function uploadImage(buffer, { folder = DEFAULT_IMAGE_FOLDER } = {}) {
  assertConfigured();
  const cloudinary = getCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image", transformation: [INCOMING_TRANSFORMATION] },
      (err, result) => {
        if (err || !result) {
          console.error("Cloudinary upload failed:", err?.message || "no result");
          reject(new ApiError(502, "Image upload failed. Please try again."));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

// Never throws: deleting a product must not fail because of Cloudinary.
export async function deleteImage(publicId) {
  assertConfigured();
  try {
    const result = await getCloudinary().uploader.destroy(publicId, { resource_type: "image" });
    if (result?.result !== "ok") {
      console.warn(`Cloudinary destroy for ${publicId} returned: ${result?.result}`);
    }
    return result;
  } catch (err) {
    console.error(`Cloudinary destroy for ${publicId} failed:`, err?.message || err);
    return null;
  }
}
