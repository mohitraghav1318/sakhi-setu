// The only module that talks to Gemini (`@google/genai`). Feature services
// build prompts and validate output; this module owns the client, model
// resolution, timeout (abort), retry, error -> ApiError mapping, failure
// logging, the per-user window limit and AiUsage logging (via ./usage.js).
import { GoogleGenAI, Type } from "@google/genai";
import ApiError from "../../utils/ApiError.js";
import {
  AI_ERROR_CODES,
  AI_FEATURES,
  WINDOW_LIMITS,
  checkWindowLimit,
  logUsage,
} from "./usage.js";

// Re-exported so feature services can declare response schemas without
// importing `@google/genai` themselves.
export { Type };

const DEFAULT_MODEL = process.env.AI_MODEL || "gemini-3.8-flash";
const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 30000;
// Single retry for transient upstream failures (429/503); bounds cost and latency.
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 2000;

export function isAiEnabled() {
  const flag = String(process.env.AI_ENABLED ?? "true").toLowerCase();
  return flag !== "false" && flag !== "0" && flag !== "off";
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ApiError(
      503,
      "AI assistant is not configured. Ask the administrator to set GEMINI_API_KEY."
    );
  }
  return new GoogleGenAI({ apiKey });
}

function redactSecrets(text) {
  return String(text ?? "")
    .replace(/(api[_-]?key\s*["':=]+\s*)['"]?[^'"\s,}]+/gi, "$1[redacted]")
    .replace(/(authorization\s*["':=]+\s*)[^\s,}]+/gi, "$1[redacted]")
    .replace(/(token\s*["':=]+\s*)['"]?[^'"\s,}]+/gi, "$1[redacted]")
    .replace(/(cookie\s*["':=]+\s*)[^\s}]+/gi, "$1[redacted]");
}

// Console diagnostics for failed Gemini attempts. Logs only the error shape
// needed to classify the failure. Never logs the API key,
// headers, cookies, env values, or request payloads.
function logAiFailure({ err, feature, model, timedOut, attempt }) {
  let upstream = null;
  try {
    const parsed = JSON.parse(String(err?.message ?? ""));
    if (parsed?.error && typeof parsed.error === "object") {
      upstream = {
        code: parsed.error.code ?? null,
        status: parsed.error.status ?? null,
        message: redactSecrets(parsed.error.message).slice(0, 300),
      };
    }
  } catch {
    // Message is not upstream JSON; fall through to the plain message below.
  }
  console.error("[ai] Gemini request failed", {
    feature: feature ?? null,
    attempt,
    name: err?.name ?? null,
    status: err?.status ?? err?.code ?? null,
    model,
    timedOut: Boolean(timedOut),
    message: redactSecrets(err?.message).slice(0, 300),
    upstream,
  });
}

// Daily (per-day) quota exhaustion: a retry seconds later will fail again,
// so it must not be retried. The SDK puts Google's whole JSON error body in
// err.message, including details[].violations[].quotaId, e.g.
// "GenerateRequestsPerDayPerProjectPerModel-FreeTier" (daily) vs
// "GenerateRequestsPerMinutePerProjectPerModel-FreeTier" (per minute).
export function isDailyQuotaExhausted(err) {
  const status = Number(err?.status ?? err?.code);
  const message = String(err?.message ?? "");
  if (status !== 429 && !/resource_exhausted/i.test(message)) return false;
  return /PerDay|per[ _-]?day|daily/i.test(message);
}

function isTransientFailure(err) {
  if (isDailyQuotaExhausted(err)) return false;
  const status = Number(err?.status ?? err?.code);
  if (status === 429 || status === 503) return true;
  return /unavailable|overloaded|resource_exhausted|rate limit|temporarily|try again later|fetch failed|network|ENOTFOUND|ECONNREFUSED|EAI_AGAIN|UND_ERR|socket hang up/i.test(
    String(err?.message ?? "")
  );
}

// Maps a Gemini/SDK error to the user-facing ApiError plus the AiUsage
// errorCode. Returns instead of throwing so callModel can record the code.
function mapGeminiError(err, { timedOut = false } = {}) {
  if (err instanceof ApiError) return { error: err, code: AI_ERROR_CODES.MODEL_ERROR };
  const status = Number(err?.status ?? err?.code) || null;
  const message = String(err?.message || "");
  const fail = (code, statusCode, userMessage) => {
    const out = new ApiError(statusCode, userMessage);
    out.cause = err;
    return { error: out, code };
  };
  if (timedOut || /AI request timed out|timed out|timeout error|deadline exceeded/i.test(message)) {
    return fail(AI_ERROR_CODES.TIMEOUT, 504, "AI request timed out. Please try again.");
  }
  if (status === 429 || /resource_exhausted|quota|rate limit/i.test(message)) {
    const code = isDailyQuotaExhausted(err) ? AI_ERROR_CODES.QUOTA_EXHAUSTED : AI_ERROR_CODES.RATE_LIMITED;
    return fail(code, 429, "AI is busy right now (rate limited). Please try again shortly.");
  }
  if (status === 503 || /unavailable|overloaded|try again later/i.test(message)) {
    return fail(AI_ERROR_CODES.OVERLOADED, 503, "AI model is overloaded right now. Please try again in a moment.");
  }
  if (status === 404 || /not_?found|is not found|no longer available/i.test(message)) {
    return fail(AI_ERROR_CODES.MODEL_ERROR, 502, "AI model is unavailable. Ask the administrator to check AI_MODEL.");
  }
  if (status === 401 || status === 403 || /api[_-]?key|unauthorized|permission_denied/i.test(message)) {
    return fail(AI_ERROR_CODES.MODEL_ERROR, 502, "AI service rejected the request (invalid API key or permissions).");
  }
  if (status === 400 || /invalid_argument|bad request/i.test(message)) {
    return fail(AI_ERROR_CODES.MODEL_ERROR, 502, "AI rejected the request as invalid. Please try different inputs.");
  }
  if (/fetch failed|network|ENOTFOUND|ECONNREFUSED|EAI_AGAIN|UND_ERR|socket hang up/i.test(message)) {
    return fail(AI_ERROR_CODES.MODEL_ERROR, 502, "Could not reach the AI service. Please check connection and try again.");
  }
  // 5xx and anything unknown.
  return fail(AI_ERROR_CODES.MODEL_ERROR, 502, "AI service failed. Please try again.");
}

// One Gemini attempt, bounded by TIMEOUT_MS. On timeout the request is
// aborted (config.abortSignal -> fetch), not just abandoned. The timer is
// always cleared. The race also covers a transport that ignores the signal.
// `state.timedOut` tells the caller whether a failure was our timeout.
async function attemptOnce(ai, { model, contents, config }, state) {
  const controller = new AbortController();
  state.timedOut = false;
  const aborted = new Promise((_, reject) => {
    controller.signal.addEventListener(
      "abort",
      () => reject(new Error("AI request timed out.")),
      { once: true }
    );
  });
  const timer = setTimeout(() => {
    state.timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents,
        config: { ...config, abortSignal: controller.signal },
      }),
      aborted,
    ]);
    return response;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Single entry point for every Gemini call.
 * - feature: an AiFeature key (validated).
 * - userId: required for features with a window limit (usage.js WINDOW_LIMITS).
 * - validate(response): optional. Parses/validates the raw response and
 *   returns what callModel should return. If it throws, the call is logged
 *   as success=false / INVALID_OUTPUT and the error is rethrown unchanged.
 * Order: AI_ENABLED -> API key -> window limit -> Gemini (timeout + retry)
 * -> validate. Exactly one AiUsage row is written per call that reached
 * Gemini (after retries, in finally); disabled/unconfigured/limited calls
 * write none.
 */
export async function callModel({ feature, userId = null, contents, config, validate }) {
  if (!AI_FEATURES.includes(feature)) {
    throw new TypeError(`callModel: unknown AI feature "${feature}".`);
  }
  if (WINDOW_LIMITS[feature] && !Number.isInteger(userId)) {
    throw new TypeError(`callModel: feature ${feature} needs an integer userId.`);
  }
  if (!isAiEnabled()) {
    throw new ApiError(503, "AI assistant is currently disabled.");
  }
  const ai = getClient();
  const model = process.env.AI_MODEL || DEFAULT_MODEL;

  await checkWindowLimit(userId, feature);

  const startedAt = Date.now();
  let response;
  let outcome = { success: false, errorCode: AI_ERROR_CODES.MODEL_ERROR };
  try {
    let lastError = null;
    let lastTimedOut = false;
    const state = { timedOut: false };
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        response = await attemptOnce(ai, { model, contents, config }, state);
        lastError = null;
        break;
      } catch (err) {
        lastError = err;
        const timedOut = state.timedOut;
        lastTimedOut = timedOut;
        logAiFailure({ err, feature, model, timedOut, attempt });
        if (timedOut || attempt >= MAX_ATTEMPTS || !isTransientFailure(err)) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
    if (lastError) {
      const { error, code } = mapGeminiError(lastError, { timedOut: lastTimedOut });
      outcome.errorCode = code;
      throw error;
    }

    let result = response;
    if (validate) {
      try {
        result = await validate(response);
      } catch (err) {
        outcome.errorCode = AI_ERROR_CODES.INVALID_OUTPUT;
        throw err;
      }
    }
    outcome = { success: true, errorCode: null };
    return result;
  } finally {
    logUsage({
      userId,
      feature,
      model,
      response,
      latencyMs: Date.now() - startedAt,
      ...outcome,
    });
  }
}

// Shared plain-text helper (used by the doubt bot). Returns the trimmed
// model text; an empty answer (502) or a `validate(text)` failure is
// recorded as INVALID_OUTPUT.
export async function generateTextAnswer(
  prompt,
  { maxOutputTokens = 1024, temperature = 0.5, feature, userId, validate } = {}
) {
  return callModel({
    feature,
    userId,
    contents: prompt,
    config: { maxOutputTokens, temperature },
    validate: (response) => {
      const text = String(response?.text ?? "").trim();
      if (!text) {
        throw new ApiError(502, "AI returned an empty answer. Please try again.");
      }
      return validate ? validate(text) : text;
    },
  });
}
