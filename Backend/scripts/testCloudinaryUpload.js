import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import "dotenv/config";
import { uploadImage, deleteImage } from "../src/services/upload.service.js";

// Smoke test for Cloudinary: uploads a 1x1 PNG to lms/test, then deletes it.
// Usage (from Backend/): node scripts/testCloudinaryUpload.js
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

try {
  const { url, publicId } = await uploadImage(PNG_1X1, { folder: "lms/test" });
  console.log("Uploaded:");
  console.log("  url:     ", url);
  console.log("  publicId:", publicId);

  const result = await deleteImage(publicId);
  console.log("Delete result:", result?.result ?? "failed");
  process.exit(result?.result === "ok" ? 0 : 1);
} catch (err) {
  console.error("Upload test failed:", err.statusCode ?? "", err.message);
  process.exit(1);
}
