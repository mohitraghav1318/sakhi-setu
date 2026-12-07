// The only module that talks to Gemini (`@google/genai`). Feature services
// build prompts and validate output; this module owns the client, model
// resolution, timeout, retry, error -> ApiError mapping and failure logging.
// Moved verbatim from aiCourse.service.js (Stage 1, ai-layer steps 1-2).
import { GoogleGenAI, Type } from "@google/genai";
import ApiError from "../../utils/ApiError.js";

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

// Temporary diagnostics for the Gemini 502 investigation. Logs only the
// error shape needed to classify the failure. Never logs the API key,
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

function isTransientFailure(err) {
  const status = Number(err?.status ?? err?.code);
  if (status === 429 || status === 503) return true;
  return /unavailable|overloaded|resource_exhausted|rate limit|temporarily|try again later|fetch failed|network|ENOTFOUND|ECONNREFUSED|EAI_AGAIN|UND_ERR|socket hang up/i.test(
    String(err?.message ?? "")
  );
}

function mapGeminiError(err, { timedOut = false } = {}) {
  if (err instanceof ApiError) throw err;
  const status = Number(err?.status ?? err?.code) || null;
  const message = String(err?.message || "");
  const fail = (statusCode, userMessage) => {
    const out = new ApiError(statusCode, userMessage);
    out.cause = err;
    throw out;
  };
  if (timedOut || /AI request timed out|timed out|timeout error|deadline exceeded/i.test(message)) {
    return fail(504, "AI request timed out. Please try again.");
  }
  if (status === 429 || /resource_exhausted|quota|rate limit/i.test(message)) {
    return fail(429, "AI is busy right now (rate limited). Please try again shortly.");
  }
  if (status === 503 || /unavailable|overloaded|try again later/i.test(message)) {
    return fail(503, "AI model is overloaded right now. Please try again in a moment.");
  }
  if (status === 404 || /not_?found|is not found|no longer available/i.test(message)) {
    return fail(502, "AI model is unavailable. Ask the administrator to check AI_MODEL.");
  }
  if (status === 401 || status === 403 || /api[_-]?key|unauthorized|permission_denied/i.test(message)) {
    return fail(502, "AI service rejected the request (invalid API key or permissions).");
  }
  if (status === 400 || /invalid_argument|bad request/i.test(message)) {
    return fail(502, "AI rejected the request as invalid. Please try different inputs.");
  }
  if (/fetch failed|network|ENOTFOUND|ECONNREFUSED|EAI_AGAIN|UND_ERR|socket hang up/i.test(message)) {
    return fail(502, "Could not reach the AI service. Please check connection and try again.");
  }
  if (status && status >= 500) {
    return fail(502, "AI service failed. Please try again.");
  }
  return fail(502, "AI service failed. Please try again.");
}

// Single entry point for every Gemini call. `feature` is a free-form label
// for now ("COURSE_OUTLINE", "DOUBT_BOT"); it becomes the AiFeature enum in
// ai-layer step 3. Returns the raw model response; callers validate it.
export async function callModel({ feature, contents, config }) {
  if (!isAiEnabled()) {
    throw new ApiError(503, "AI assistant is currently disabled.");
  }
  const ai = getClient();
  const model = process.env.AI_MODEL || DEFAULT_MODEL;

  let response;
  let lastError = null;
  let lastTimedOut = false;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let timedOut = false;
    try {
      response = await Promise.race([
        ai.models.generateContent({ model, contents, config }),
        new Promise((_, reject) =>
          setTimeout(() => {
            timedOut = true;
            reject(new Error("AI request timed out."));
          }, TIMEOUT_MS)
        ),
      ]);
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      lastTimedOut = timedOut;
      logAiFailure({ err, feature, model, timedOut, attempt });
      if (timedOut || attempt >= MAX_ATTEMPTS || !isTransientFailure(err)) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
  if (lastError) {
    mapGeminiError(lastError, { timedOut: lastTimedOut });
  }
  return response;
}

// Shared plain-text helper (used by the doubt bot). Returns the trimmed
// model text; throws 502 when the model returns nothing.
export async function generateTextAnswer(
  prompt,
  { maxOutputTokens = 1024, temperature = 0.5, feature = "TEXT_ANSWER" } = {}
) {
  const response = await callModel({
    feature,
    contents: prompt,
    config: { maxOutputTokens, temperature },
  });
  const text = String(response?.text ?? "").trim();
  if (!text) {
    throw new ApiError(502, "AI returned an empty answer. Please try again.");
  }
  return text;
}
