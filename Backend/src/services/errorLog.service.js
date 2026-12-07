import prisma from "../config/db.js";

const MAX_MESSAGE = 500;
const MAX_STACK = 4000;

const truncate = (value, max) => {
  if (value == null) return null;
  const text = String(value);
  return text.length > max ? text.slice(0, max) : text;
};

/**
 * Stores a 5xx error in the ErrorLog table (read it in Prisma Studio).
 * Fire-and-forget: call it without await. It never throws or rejects, because a
 * logging failure must not turn into a second error for the request.
 */
export const logError = ({ err, req, statusCode }) => {
  try {
    const userId = Number.isInteger(req?.user?.id) ? req.user.id : null;

    return prisma.errorLog
      .create({
        data: {
          status: statusCode,
          message: truncate(err?.message || "Unknown error", MAX_MESSAGE),
          path: truncate(req?.originalUrl || req?.url || "unknown", MAX_MESSAGE),
          method: req?.method || "UNKNOWN",
          userId,
          stack: truncate(err?.stack, MAX_STACK),
        },
      })
      .catch((logErr) => {
        console.error("[errorLog] failed to store error:", logErr.message);
      });
  } catch (logErr) {
    console.error("[errorLog] failed to store error:", logErr?.message);
    return Promise.resolve();
  }
};
