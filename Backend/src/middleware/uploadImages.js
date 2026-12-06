import multer from "multer";
import ApiError from "../utils/ApiError.js";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMAGES = 4;
export const IMAGE_FIELD = "images";

const ALLOWED_TYPES = {
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
  ".webp": ["image/webp"],
};

const TYPE_MESSAGE = "Unsupported image type. Upload JPG, PNG or WEBP images.";

function fileExtension(name) {
  const dot = String(name || "").lastIndexOf(".");
  return dot >= 0 ? String(name).slice(dot).toLowerCase() : "";
}

const upload = multer({
  storage: multer.memoryStorage(), // never write uploads to disk
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_IMAGES },
  fileFilter: (req, file, cb) => {
    const allowed = ALLOWED_TYPES[fileExtension(file.originalname)];
    if (!allowed || !allowed.includes(file.mimetype)) {
      cb(new ApiError(400, TYPE_MESSAGE));
      return;
    }
    cb(null, true);
  },
});

const multerMessages = {
  LIMIT_FILE_SIZE: "Image is too large. Maximum size is 2 MB per image.",
  LIMIT_FILE_COUNT: `Too many images. You can upload at most ${MAX_IMAGES} images.`,
  LIMIT_UNEXPECTED_FILE: `Too many images, or wrong field name. Upload at most ${MAX_IMAGES} images in "${IMAGE_FIELD}".`,
};

// Promise-style parser: await parseImageUpload(req, res); files land in req.files.
export function parseImageUpload(req, res) {
  return new Promise((resolve, reject) => {
    upload.array(IMAGE_FIELD, MAX_IMAGES)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        reject(new ApiError(400, multerMessages[err.code] || "Image upload failed. Please try again."));
        return;
      }
      if (err) {
        reject(err instanceof ApiError ? err : new ApiError(400, "Invalid image."));
        return;
      }
      resolve(req.files || []);
    });
  });
}

// Express middleware form of the same parser.
export function uploadImages(req, res, next) {
  parseImageUpload(req, res).then(() => next(), next);
}
