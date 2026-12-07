// AI usage logging and the per-user rolling-window limit
// (docs/design/ai-layer.md §6, §7). Both use DATABASE time (`now()`), never
// the app clock, so app/DB clock skew cannot shift the window.
// `createdAt` is a timestamp without time zone holding UTC (Prisma's
// convention), hence `now() AT TIME ZONE 'UTC'` on both sides.
import prisma from "../../config/db.js";
import ApiError from "../../utils/ApiError.js";

// Keys of the AiFeature enum in prisma/schema.prisma.
export const AI_FEATURES = Object.freeze([
  "COURSE_OUTLINE",
  "DOUBT_BOT",
  "LISTING_DRAFT",
  "BUY_REQUEST_PARSE",
]);

// Values stored in AiUsage.errorCode (null on success).
export const AI_ERROR_CODES = Object.freeze({
  TIMEOUT: "TIMEOUT", // our timeout fired; request aborted
  RATE_LIMITED: "RATE_LIMITED", // 429 per-minute / unspecified rate limit
  QUOTA_EXHAUSTED: "QUOTA_EXHAUSTED", // 429 daily (per-day) quota used up
  OVERLOADED: "OVERLOADED", // 503 model overloaded / unavailable
  INVALID_OUTPUT: "INVALID_OUTPUT", // Gemini answered, the feature rejected the output
  MODEL_ERROR: "MODEL_ERROR", // anything else (bad model, key, request, network, 5xx)
});

// Rolling window: max N calls per user per feature in the last 10 minutes.
// A feature without an entry has no window limit (BUY_REQUEST_PARSE is a
// system call, covered by buyRequestLimiter). The window length itself is
// the `interval '10 minutes'` literal in the query below.
export const WINDOW_LIMITS = Object.freeze({
  DOUBT_BOT: 10,
  LISTING_DRAFT: 5,
  COURSE_OUTLINE: 10,
});

export const AI_WINDOW_LIMIT_MESSAGE =
  "Too many AI requests. Please wait a few minutes and try again.";

// Tests swap in a fake client; the app always uses the real one.
let db = prisma;
export function setUsageDb(client) {
  db = client ?? prisma;
}

const toTokenCount = (value) => (Number.isInteger(value) && value >= 0 ? value : null);

/**
 * Writes one AiUsage row. Fire-and-forget: call it without await. It never
 * throws or rejects; a logging failure must not fail the AI request.
 * Tokens come from response.usageMetadata (null when missing). Output
 * tokens include thinking tokens, because both are billed as output.
 */
export const logUsage = ({ userId, feature, model, response, latencyMs, success, errorCode }) => {
  try {
    const usage = response?.usageMetadata ?? {};
    const candidates = toTokenCount(usage.candidatesTokenCount);
    const thoughts = toTokenCount(usage.thoughtsTokenCount);
    const outputTokens = candidates === null && thoughts === null ? null : (candidates ?? 0) + (thoughts ?? 0);

    return db
      .$executeRaw`INSERT INTO "AiUsage" ("userId", "feature", "model", "inputTokens", "outputTokens", "latencyMs", "success", "errorCode", "createdAt")
        VALUES (${Number.isInteger(userId) ? userId : null}, ${feature}::"AiFeature", ${String(model)},
                ${toTokenCount(usage.promptTokenCount)}, ${outputTokens},
                ${Math.max(0, Math.round(Number(latencyMs) || 0))}, ${Boolean(success)},
                ${success ? null : errorCode || AI_ERROR_CODES.MODEL_ERROR}, now() AT TIME ZONE 'UTC')`
      .catch((err) => {
        console.error("[aiUsage] failed to store usage:", err?.message);
      });
  } catch (err) {
    console.error("[aiUsage] failed to store usage:", err?.message);
    return Promise.resolve();
  }
};

/**
 * Throws ApiError 429 (with `retryAfterSec`) when the user already has
 * WINDOW_LIMITS[feature] calls for this feature in the last 10 minutes.
 * retryAfterSec = when enough rows have left the window for one more call:
 * the oldest row's createdAt + 10 min - now (ceil, whole seconds). If more
 * than N rows slipped in (concurrent requests), it is the row that frees the
 * N-th slot rather than the very oldest.
 */
export async function checkWindowLimit(userId, feature) {
  const limit = WINDOW_LIMITS[feature];
  if (!limit) return;

  const rows = await db.$queryRaw`
    SELECT CEIL(EXTRACT(EPOCH FROM ("createdAt" + interval '10 minutes' - (now() AT TIME ZONE 'UTC'))))::int AS "expiresInSec"
    FROM "AiUsage"
    WHERE "userId" = ${userId}
      AND "feature" = ${feature}::"AiFeature"
      AND "createdAt" > (now() AT TIME ZONE 'UTC') - interval '10 minutes'
    ORDER BY "createdAt" ASC`;

  if (rows.length < limit) return;

  const freeing = rows[rows.length - limit];
  const retryAfterSec = Math.max(1, Number(freeing?.expiresInSec) || 1);
  const err = new ApiError(429, AI_WINDOW_LIMIT_MESSAGE);
  err.retryAfterSec = retryAfterSec;
  throw err;
}
