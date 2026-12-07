// Tests for the AI client (timeout/abort, retry rules, AiUsage logging,
// rolling-window limit). No network and no database: the real
// `@google/genai` SDK runs against a stubbed globalThis.fetch, and usage.js
// gets a fake DB client that emulates its two SQL statements with a
// controllable clock. Run with: node --test src/services/ai/aiClient.test.js
import { describe, it, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";

process.env.GEMINI_API_KEY = "test-key";
process.env.AI_ENABLED = "true";
process.env.AI_TIMEOUT_MS = "150";
delete process.env.AI_MODEL;

const { callModel, generateTextAnswer, isDailyQuotaExhausted } = await import("./aiClient.js");
const { setUsageDb, WINDOW_LIMITS, AI_WINDOW_LIMIT_MESSAGE } = await import("./usage.js");
const { generateCourseOutline } = await import("../aiCourse.service.js");
const { answerTutor } = await import("../doubtBot.service.js");
const { default: errorHandler } = await import("../../middleware/errorHandler.js");
const { default: ApiError } = await import("../../utils/ApiError.js");

// ---------- fake DB (emulates the INSERT and the window SELECT) ----------
function makeFakeDb() {
  const db = {
    rows: [],
    nowSec: 1_000_000,
    advance(sec) {
      db.nowSec += sec;
    },
    // logUsage: INSERT ... VALUES (userId, feature, model, inputTokens, outputTokens, latencyMs, success, errorCode, now())
    $executeRaw(_strings, ...v) {
      const [userId, feature, model, inputTokens, outputTokens, latencyMs, success, errorCode] = v;
      db.rows.push({ userId, feature, model, inputTokens, outputTokens, latencyMs, success, errorCode, createdAtSec: db.nowSec });
      return Promise.resolve(1);
    },
    // checkWindowLimit: rows of (userId, feature) in the last 600 s, oldest first.
    $queryRaw(_strings, userId, feature) {
      return Promise.resolve(
        db.rows
          .filter((r) => r.userId === userId && r.feature === feature && r.createdAtSec > db.nowSec - 600)
          .sort((a, b) => a.createdAtSec - b.createdAtSec)
          .map((r) => ({ expiresInSec: Math.ceil(r.createdAtSec + 600 - db.nowSec) }))
      );
    },
  };
  return db;
}

// ---------- fetch stub (the real SDK builds the request and parses the reply) ----------
const realFetch = globalThis.fetch;
let fetchCalls = [];
let nextReply = null; // (url, init) => Response | Promise

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const okText = (text, usage = { promptTokenCount: 12, candidatesTokenCount: 5, thoughtsTokenCount: 3 }) => () =>
  json({ candidates: [{ content: { role: "model", parts: [{ text }] } }], ...(usage && { usageMetadata: usage }) });

const errorReply = (code, status, message, details = []) => () =>
  json({ error: { code, status, message, details } }, code);

// Shapes of real Gemini 429 bodies (google.rpc.QuotaFailure).
const DAILY_QUOTA_429 = errorReply(429, "RESOURCE_EXHAUSTED", "You exceeded your current quota, please check your plan and billing details.", [
  {
    "@type": "type.googleapis.com/google.rpc.QuotaFailure",
    violations: [
      {
        quotaMetric: "generativelanguage.googleapis.com/generate_content_free_tier_requests",
        quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier",
        quotaDimensions: { location: "global", model: "gemini-test" },
        quotaValue: "250",
      },
    ],
  },
  { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "41s" },
]);
const MINUTE_QUOTA_429 = errorReply(429, "RESOURCE_EXHAUSTED", "You exceeded your current quota, please check your plan and billing details.", [
  {
    "@type": "type.googleapis.com/google.rpc.QuotaFailure",
    violations: [
      {
        quotaMetric: "generativelanguage.googleapis.com/generate_content_free_tier_requests",
        quotaId: "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",
        quotaValue: "10",
      },
    ],
  },
]);

// ---------- timer tracking (proves the timeout timer is always cleared) ----------
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
const pendingAiTimers = new Set();

let db;
const silence = { error: console.error, warn: console.warn };

before(() => {
  globalThis.fetch = async (url, init) => {
    fetchCalls.push({ url: String(url), init });
    return nextReply(url, init);
  };
  globalThis.setTimeout = (fn, ms, ...args) => {
    const id = realSetTimeout(
      (...a) => {
        pendingAiTimers.delete(id);
        fn(...a);
      },
      ms,
      ...args
    );
    if (ms === 150) pendingAiTimers.add(id); // AI_TIMEOUT_MS
    return id;
  };
  globalThis.clearTimeout = (id) => {
    pendingAiTimers.delete(id);
    return realClearTimeout(id);
  };
  console.error = () => {}; // logAiFailure noise
  console.warn = () => {};
});

after(() => {
  globalThis.fetch = realFetch;
  globalThis.setTimeout = realSetTimeout;
  globalThis.clearTimeout = realClearTimeout;
  console.error = silence.error;
  console.warn = silence.warn;
  setUsageDb(null);
});

beforeEach(() => {
  db = makeFakeDb();
  setUsageDb(db);
  fetchCalls = [];
  nextReply = okText("Use a fine needle.");
  pendingAiTimers.clear();
  process.env.AI_ENABLED = "true";
});

const rejects = async (promise) => {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error("expected a rejection");
};

const ask = (userId = 1) =>
  generateTextAnswer("Q?", { feature: "DOUBT_BOT", userId, maxOutputTokens: 64, temperature: 0.4 });

// ---------------------------------------------------------------------------

describe("1.2b timeout aborts the request", () => {
  it("aborts the Gemini fetch via AbortSignal and maps to 504", async () => {
    let seenSignal = null;
    nextReply = (_url, init) =>
      new Promise((_, reject) => {
        seenSignal = init.signal;
        init.signal.addEventListener("abort", () => reject(init.signal.reason));
      });
    const started = Date.now();
    const err = await rejects(ask());
    assert.equal(err.statusCode, 504);
    assert.equal(err.message, "AI request timed out. Please try again.");
    assert.ok(seenSignal, "SDK passed a signal to fetch");
    assert.equal(seenSignal.aborted, true, "request was aborted, not abandoned");
    assert.equal(fetchCalls.length, 1, "timeouts are not retried");
    assert.ok(Date.now() - started < 1500);
    assert.equal(pendingAiTimers.size, 0, "no dangling timer");
    assert.equal(db.rows.length, 1);
    assert.equal(db.rows[0].errorCode, "TIMEOUT");
    assert.equal(db.rows[0].success, false);
  });

  it("still times out when the transport ignores the signal", async () => {
    nextReply = () => new Promise(() => {}); // never settles, ignores abort
    const err = await rejects(ask());
    assert.equal(err.statusCode, 504);
    assert.equal(pendingAiTimers.size, 0);
  });

  it("clears the timer on success and on a non-timeout failure", async () => {
    await ask();
    assert.equal(pendingAiTimers.size, 0, "after success");
    nextReply = errorReply(400, "INVALID_ARGUMENT", "bad");
    await rejects(ask());
    assert.equal(pendingAiTimers.size, 0, "after failure");
  });

  it("abortSignal is client-only: not sent in the request body", async () => {
    await ask();
    const body = JSON.parse(fetchCalls[0].init.body);
    assert.equal(JSON.stringify(body).includes("abortSignal"), false);
    assert.deepEqual(body.generationConfig, { maxOutputTokens: 64, temperature: 0.4 });
  });
});

describe("1.2b daily-quota 429 is not retried", () => {
  it("detects daily vs per-minute quota from the SDK error body", () => {
    const sdkError = (body) => Object.assign(new Error(JSON.stringify(body)), { status: 429 });
    const daily = { error: { code: 429, status: "RESOURCE_EXHAUSTED", details: [{ violations: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" }] }] } };
    const minute = { error: { code: 429, status: "RESOURCE_EXHAUSTED", details: [{ violations: [{ quotaId: "GenerateRequestsPerMinutePerProjectPerModel-FreeTier" }] }] } };
    assert.equal(isDailyQuotaExhausted(sdkError(daily)), true);
    assert.equal(isDailyQuotaExhausted(sdkError(minute)), false);
    assert.equal(isDailyQuotaExhausted(Object.assign(new Error("fetch failed"), { status: 503 })), false);
  });

  it("daily quota: one attempt, same 429 message, logged QUOTA_EXHAUSTED", async () => {
    nextReply = DAILY_QUOTA_429;
    const err = await rejects(ask());
    assert.equal(err.statusCode, 429);
    assert.equal(err.message, "AI is busy right now (rate limited). Please try again shortly.");
    assert.equal(fetchCalls.length, 1);
    assert.equal(db.rows.length, 1);
    assert.equal(db.rows[0].errorCode, "QUOTA_EXHAUSTED");
  });

  it("per-minute 429 is still retried once (2 attempts, ONE usage row)", async () => {
    nextReply = MINUTE_QUOTA_429;
    const err = await rejects(ask());
    assert.equal(err.statusCode, 429);
    assert.equal(fetchCalls.length, 2);
    assert.equal(db.rows.length, 1, "one row per callModel, not per attempt");
    assert.equal(db.rows[0].errorCode, "RATE_LIMITED");
  });

  it("503 is still retried once and logged OVERLOADED", async () => {
    nextReply = errorReply(503, "UNAVAILABLE", "The model is overloaded.");
    const err = await rejects(ask());
    assert.equal(err.statusCode, 503);
    assert.equal(fetchCalls.length, 2);
    assert.deepEqual(db.rows.map((r) => r.errorCode), ["OVERLOADED"]);
  });
});

describe("1.2b mapGeminiError messages unchanged", () => {
  for (const [code, status, expected] of [
    [404, "NOT_FOUND", "AI model is unavailable. Ask the administrator to check AI_MODEL."],
    [403, "PERMISSION_DENIED", "AI service rejected the request (invalid API key or permissions)."],
    [400, "INVALID_ARGUMENT", "AI rejected the request as invalid. Please try different inputs."],
    [500, "INTERNAL", "AI service failed. Please try again."],
  ]) {
    it(`${code} -> 502 "${expected}" (MODEL_ERROR, 1 attempt)`, async () => {
      nextReply = errorReply(code, status, "upstream says no");
      const err = await rejects(ask());
      assert.equal(err.statusCode, 502);
      assert.equal(err.message, expected);
      assert.equal(fetchCalls.length, 1);
      assert.deepEqual(db.rows.map((r) => r.errorCode), ["MODEL_ERROR"]);
    });
  }
});

describe("1.3 AiUsage logging", () => {
  it("one success row with tokens, model, feature, user", async () => {
    const answer = await ask(7);
    assert.equal(answer, "Use a fine needle.");
    assert.equal(db.rows.length, 1);
    const row = db.rows[0];
    assert.equal(row.userId, 7);
    assert.equal(row.feature, "DOUBT_BOT");
    assert.equal(row.model, "gemini-3.8-flash");
    assert.equal(row.inputTokens, 12);
    assert.equal(row.outputTokens, 8, "candidates + thoughts");
    assert.equal(row.success, true);
    assert.equal(row.errorCode, null);
    assert.ok(Number.isInteger(row.latencyMs) && row.latencyMs >= 0);
  });

  it("missing usageMetadata -> null tokens", async () => {
    nextReply = okText("ok", null);
    await ask();
    assert.equal(db.rows[0].inputTokens, null);
    assert.equal(db.rows[0].outputTokens, null);
  });

  it("no row when AI is disabled, and no Gemini call", async () => {
    process.env.AI_ENABLED = "false";
    const err = await rejects(ask());
    assert.equal(err.statusCode, 503);
    assert.equal(fetchCalls.length, 0);
    assert.equal(db.rows.length, 0);
  });

  it("rejects unknown features and a missing userId for limited features", async () => {
    await assert.rejects(callModel({ feature: "TEXT_ANSWER", userId: 1, contents: "x" }), TypeError);
    await assert.rejects(callModel({ feature: "DOUBT_BOT", contents: "x" }), TypeError);
    assert.equal(fetchCalls.length, 0);
    assert.equal(db.rows.length, 0);
  });

  it("a failing DB write never fails the AI call", async () => {
    setUsageDb({ ...db, $executeRaw: () => Promise.reject(new Error("db down")) });
    assert.equal(await ask(), "Use a fine needle.");
  });
});

describe("1.3 INVALID_OUTPUT", () => {
  const outlineInput = { topic: "Pickle", occupation: "FOOD_PROCESSING", level: "beginner", language: "both", lessonCount: 3, userId: 3 };

  it("outline that fails JSON parsing -> 502, row INVALID_OUTPUT with tokens", async () => {
    nextReply = okText("not json");
    const err = await rejects(generateCourseOutline(outlineInput));
    assert.equal(err.statusCode, 502);
    assert.equal(err.message, "AI returned an unreadable outline. Please try again.");
    assert.equal(db.rows.length, 1);
    assert.equal(db.rows[0].feature, "COURSE_OUTLINE");
    assert.equal(db.rows[0].success, false);
    assert.equal(db.rows[0].errorCode, "INVALID_OUTPUT");
    assert.equal(db.rows[0].inputTokens, 12);
  });

  it("outline rejected by sanitizeOutline -> INVALID_OUTPUT", async () => {
    nextReply = okText(JSON.stringify({ title: "T", descriptionEn: "e", descriptionHi: "h", objectives: [], lessons: [] }));
    const err = await rejects(generateCourseOutline(outlineInput));
    assert.equal(err.message, "AI returned no learning objectives. Please try again.");
    assert.equal(db.rows[0].errorCode, "INVALID_OUTPUT");
  });

  it("valid outline -> success row", async () => {
    nextReply = okText(JSON.stringify({ title: "T", descriptionEn: "e", descriptionHi: "h", objectives: ["o"], lessons: [{ title: "L", summary: "s" }] }));
    const outline = await generateCourseOutline(outlineInput);
    assert.equal(outline.title, "T");
    assert.equal(db.rows[0].success, true);
  });

  it("doubt bot: empty or overlong answer -> INVALID_OUTPUT", async () => {
    const tutor = () =>
      answerTutor({ course: { title: "C", category: "TAILORING", lessons: [] }, excerpts: [], matchedNotes: false, question: "how?", language: "en", userId: 4 });
    nextReply = okText("   ");
    assert.equal((await rejects(tutor())).message, "AI returned an empty answer. Please try again.");
    nextReply = okText("x".repeat(5000));
    assert.equal((await rejects(tutor())).message, "AI returned an unusable answer. Please try again.");
    assert.deepEqual(db.rows.map((r) => [r.feature, r.success, r.errorCode]), [
      ["DOUBT_BOT", false, "INVALID_OUTPUT"],
      ["DOUBT_BOT", false, "INVALID_OUTPUT"],
    ]);
  });
});

describe("1.4 rolling window limit", () => {
  it("config: DOUBT_BOT 10, LISTING_DRAFT 5, COURSE_OUTLINE 10", () => {
    assert.deepEqual({ ...WINDOW_LIMITS }, { DOUBT_BOT: 10, LISTING_DRAFT: 5, COURSE_OUTLINE: 10 });
  });

  it("blocks the 11th DOUBT_BOT call with retryAfterSec from the oldest row", async () => {
    for (let i = 0; i < 10; i++) {
      await ask(1);
      db.advance(30); // calls at t0, t0+30, ..., t0+270
    }
    // now = t0+300 -> oldest (t0) leaves the window at t0+600 -> 300 s
    const err = await rejects(ask(1));
    assert.equal(err.statusCode, 429);
    assert.equal(err.message, AI_WINDOW_LIMIT_MESSAGE);
    assert.equal(err.retryAfterSec, 300);
    assert.equal(fetchCalls.length, 10, "blocked call never reached Gemini");
    assert.equal(db.rows.length, 10, "blocked call is not logged");

    db.advance(299.5); // 0.5 s before the oldest expires -> rounded UP to 1
    assert.equal((await rejects(ask(1))).retryAfterSec, 1);
    db.advance(0.5); // oldest row has left the window -> allowed again
    assert.equal(await ask(1), "Use a fine needle.");
  });

  it("failed calls that reached Gemini count toward the window", async () => {
    nextReply = errorReply(400, "INVALID_ARGUMENT", "bad");
    for (let i = 0; i < 10; i++) await rejects(ask(1));
    nextReply = okText("ok");
    assert.equal((await rejects(ask(1))).retryAfterSec, 600);
  });

  it("is per user and per feature", async () => {
    for (let i = 0; i < 10; i++) await ask(1);
    assert.equal((await rejects(ask(1))).statusCode, 429);
    assert.equal(await ask(2), "Use a fine needle.", "another user is not affected");
    nextReply = okText(JSON.stringify({ title: "T", descriptionEn: "e", descriptionHi: "h", objectives: ["o"], lessons: [{ title: "L", summary: "s" }] }));
    const outline = await generateCourseOutline({ topic: "Pickle", occupation: "FOOD_PROCESSING", level: "beginner", language: "both", lessonCount: 3, userId: 1 });
    assert.equal(outline.title, "T", "same user, other feature is not affected");
  });

  it("LISTING_DRAFT allows 5", async () => {
    const draft = () => callModel({ feature: "LISTING_DRAFT", userId: 9, contents: "x", config: {} });
    for (let i = 0; i < 5; i++) await draft();
    assert.equal((await rejects(draft())).statusCode, 429);
  });
});

describe("1.4 errorHandler serialises retryAfterSec", () => {
  const run = (err) => {
    const res = {
      headers: {},
      set(k, v) {
        this.headers[k] = v;
        return this;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    errorHandler(err, { method: "POST", originalUrl: "/api/courses/1/ask" }, res, () => {});
    return res;
  };

  it("adds Retry-After header and body field for the window limit", () => {
    const err = new ApiError(429, AI_WINDOW_LIMIT_MESSAGE);
    err.retryAfterSec = 240;
    const res = run(err);
    assert.equal(res.statusCode, 429);
    assert.equal(res.headers["Retry-After"], "240");
    assert.deepEqual(res.body, { success: false, message: AI_WINDOW_LIMIT_MESSAGE, errors: [], retryAfterSec: 240 });
  });

  it("other errors keep the exact old shape", () => {
    const res = run(new ApiError(400, "Invalid question.", ["Question must be at least 3 characters long."]));
    assert.deepEqual(res.headers, {});
    assert.deepEqual(res.body, { success: false, message: "Invalid question.", errors: ["Question must be at least 3 characters long."] });
  });
});
