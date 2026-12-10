// Output validators per AI feature (docs/design/ai-layer.md §4). Hand-written
// like utils/validators.js. Each validator runs as callModel's `validate`
// callback: a throw there is logged as INVALID_OUTPUT and returned as 502.
// Never trust model output: check the shape, clip sizes, drop bad values.
import ApiError from "../../utils/ApiError.js";
import { VALID_OCCUPATIONS } from "../../constants/occupations.js";
import { PRODUCT_UNITS } from "../../utils/validators.js";

function clip(value, max) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

// Parses a structured-output (JSON) response. `message` is the 502 text.
export function parseJsonResponse(response, message) {
  try {
    return JSON.parse(response?.text);
  } catch {
    throw new ApiError(502, message);
  }
}

// ---------------------------------------------------------------------------
// Course outline (admin). Moved unchanged from services/aiCourse.service.js.
// ---------------------------------------------------------------------------

const OUTLINE_MAX = {
  topic: 120,
  title: 120,
  description: 2000,
  objective: 200,
  lessonTitle: 120,
  lessonSummary: 500,
  takeaway: 200,
  question: 300,
  option: 150,
};

export function sanitizeOutline(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ApiError(502, "AI returned an invalid outline. Please try again.");
  }

  const title = clip(raw.title, OUTLINE_MAX.title);
  const descriptionEn = clip(raw.descriptionEn, OUTLINE_MAX.description);
  const descriptionHi = clip(raw.descriptionHi, OUTLINE_MAX.description);

  if (!title || !descriptionEn || !descriptionHi) {
    throw new ApiError(502, "AI returned an incomplete outline. Please try again.");
  }

  const strArray = (value, max, limit) =>
    (Array.isArray(value) ? value : [])
      .filter((item) => typeof item === "string" && item.trim().length > 0)
      .map((item) => item.trim().slice(0, max))
      .slice(0, limit);

  const objectives = strArray(raw.objectives, OUTLINE_MAX.objective, 8);
  if (objectives.length === 0) {
    throw new ApiError(502, "AI returned no learning objectives. Please try again.");
  }

  const lessons = (Array.isArray(raw.lessons) ? raw.lessons : [])
    .filter((l) => l && typeof l.title === "string" && l.title.trim())
    .map((l, index) => ({
      order: index + 1,
      title: String(l.title).trim().slice(0, OUTLINE_MAX.lessonTitle),
      summary: clip(l.summary, OUTLINE_MAX.lessonSummary),
    }))
    .slice(0, 8);
  if (lessons.length === 0) {
    throw new ApiError(502, "AI returned no lessons. Please try again.");
  }

  const takeaways = strArray(raw.takeaways, OUTLINE_MAX.takeaway, 8);

  const quiz = (Array.isArray(raw.quiz) ? raw.quiz : [])
    .filter(
      (q) =>
        q &&
        typeof q.question === "string" &&
        q.question.trim() &&
        Array.isArray(q.options) &&
        q.options.filter((o) => typeof o === "string" && o.trim()).length >= 2
    )
    .map((q) => {
      const options = q.options
        .filter((o) => typeof o === "string" && o.trim())
        .map((o) => o.trim().slice(0, OUTLINE_MAX.option))
        .slice(0, 4);
      let answerIndex = Number.isInteger(q.answerIndex) ? q.answerIndex : 0;
      if (answerIndex < 0 || answerIndex >= options.length) answerIndex = 0;
      return {
        question: q.question.trim().slice(0, OUTLINE_MAX.question),
        options,
        answerIndex,
      };
    })
    .slice(0, 5);

  return { title, descriptionEn, descriptionHi, objectives, lessons, takeaways, quiz };
}

// ---------------------------------------------------------------------------
// Listing draft (seller, docs/design/listing-assistant.md §3).
// ---------------------------------------------------------------------------

export const LISTING_DRAFT_LIMITS = Object.freeze({
  titleMax: 80,
  descriptionMax: 600,
  // The product form needs title >= 3 and description >= 10 characters
  // (utils/validators.js validateProductInput); shorter is unusable.
  titleMin: 3,
  descriptionMin: 10,
  photoTipMax: 120,
  photoTips: 3,
  // Same ceiling as a product price (validateProductInput).
  priceMax: 1000000,
});

export const LISTING_DRAFT_INVALID_MESSAGE = "AI returned an unusable draft. Please try again.";

// Model text can carry markdown emphasis/headings or stray line noise; the
// form fields are plain text.
function plainText(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\*\*|__|`/g, "")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Cut at a word boundary when possible so a clipped title doesn't end mid-word.
function clipWords(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim();
}

const enumOrNull = (value, allowed) => (typeof value === "string" && allowed.includes(value) ? value : null);

function priceRangeOrNull(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const { min, max } = raw;
  const ok = (n) => Number.isInteger(n) && n >= 1 && n <= LISTING_DRAFT_LIMITS.priceMax;
  if (!ok(min) || !ok(max) || min > max) return null;
  return { min, max };
}

/**
 * Validates a parsed listing draft. Throws ApiError 502 (logged as
 * INVALID_OUTPUT by callModel) only when title or description is missing or
 * too short to save; every other bad field is dropped to null / [] so the
 * seller fills it in.
 */
export function sanitizeListingDraft(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ApiError(502, LISTING_DRAFT_INVALID_MESSAGE);
  }

  const title = clipWords(plainText(raw.title).replace(/\s+/g, " "), LISTING_DRAFT_LIMITS.titleMax);
  const description = clipWords(plainText(raw.description), LISTING_DRAFT_LIMITS.descriptionMax);
  if (title.length < LISTING_DRAFT_LIMITS.titleMin || description.length < LISTING_DRAFT_LIMITS.descriptionMin) {
    throw new ApiError(502, LISTING_DRAFT_INVALID_MESSAGE);
  }

  const photoTips = (Array.isArray(raw.photoTips) ? raw.photoTips : [])
    .map((tip) => clipWords(plainText(tip).replace(/\s+/g, " "), LISTING_DRAFT_LIMITS.photoTipMax))
    .filter(Boolean)
    .slice(0, LISTING_DRAFT_LIMITS.photoTips);

  return {
    title,
    description,
    category: enumOrNull(raw.category, VALID_OCCUPATIONS),
    unit: enumOrNull(raw.unit, PRODUCT_UNITS),
    priceRange: priceRangeOrNull(raw.priceRange),
    photoTips,
  };
}
