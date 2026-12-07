import ApiError from "../utils/ApiError.js";
import { logError } from "../services/errorLog.service.js";

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

// Express/body-parser errors carry `status`/`statusCode`; anything outside 4xx/5xx is a bug → 500.
const resolveStatus = (err) => {
  const code = Number(err?.statusCode || err?.status);
  return Number.isInteger(code) && code >= 400 && code <= 599 ? code : 500;
};

const errorHandler = (err, req, res, next) => {
  const statusCode = resolveStatus(err);
  const isApiError = err instanceof ApiError;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    // Bugs: full error in every environment (Render logs) + a row in ErrorLog.
    console.error(`[${statusCode}] ${req.method} ${req.originalUrl}`, err);
    logError({ err, req, statusCode }); // not awaited on purpose
  } else {
    // User mistakes: one line, not stored.
    console.warn(`[${statusCode}] ${req.method} ${req.originalUrl} — ${err?.message}`);
  }

  // ApiError messages are written for users. Unknown 5xx messages may leak internals in prod.
  const hideMessage =
    isServerError && !isApiError && process.env.NODE_ENV === "production";
  const message = hideMessage ? GENERIC_MESSAGE : err?.message || GENERIC_MESSAGE;

  // AI window limit (services/ai/usage.js): seconds until the user may try
  // again, as a Retry-After header and in the body (browsers cannot read
  // Retry-After cross-origin unless CORS exposes it). Absent otherwise.
  const retryAfterSec =
    isApiError && Number.isInteger(err.retryAfterSec) && err.retryAfterSec > 0
      ? err.retryAfterSec
      : null;
  if (retryAfterSec) res.set("Retry-After", String(retryAfterSec));

  return res.status(statusCode).json({
    success: false,
    message,
    errors: isApiError ? err.errors || [] : [],
    ...(retryAfterSec && { retryAfterSec }),
  });
};

export default errorHandler;
