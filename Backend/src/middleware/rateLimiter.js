import rateLimit from "express-rate-limit";
import ApiError from "../utils/ApiError.js";

function buildLimiter({ windowMs, max, message, keyGenerator }) {
  return rateLimit({
    windowMs,
    max,
    ...(keyGenerator && { keyGenerator }),
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(new ApiError(429, message));
    },
  });
}

export const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: "Too many attempts. Please try again in 15 minutes.",
});

export const forgotPasswordLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3,
  message: "Too many password reset requests. Please try again in 15 minutes.",
});

// Burst guard for every AI route: max 1 request per second per user
// (ai-layer.md §7). Must run after `protect` (keyed by req.user.id).
// In-memory is fine for a 1-second window. The real abuse limit is the
// DB-based rolling window in services/ai/usage.js (checkWindowLimit).
export const aiBurstLimiter = buildLimiter({
  windowMs: 1000,
  max: 1,
  message: "Too many AI requests. Please wait a second and try again.",
  keyGenerator: (req) => `user:${req.user.id}`,
});

export const notesLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  message: "Too many upload requests. Please try again later.",
});

export const imageUploadLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: "Too many image uploads. Please try again in 15 minutes.",
});

export const inquiryLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: "Too many inquiries. Please try again in an hour.",
});

export const buyRequestLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: "Too many buy requests. Please try again in an hour.",
});
