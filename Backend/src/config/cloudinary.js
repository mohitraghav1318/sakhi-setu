import { v2 as cloudinary } from "cloudinary";

const REQUIRED_ENV = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];

export function isCloudinaryConfigured() {
  return REQUIRED_ENV.every((key) => Boolean(process.env[key]));
}

let configured = false;

// Configure lazily so env from dotenv is always loaded first, whatever the import order.
export function getCloudinary() {
  if (!configured && isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

export default cloudinary;
