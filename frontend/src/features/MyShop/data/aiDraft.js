// Pure helpers for the AI Listing Assistant in the product form
// (docs/design/listing-assistant.md). No React here so they can be unit-tested.
import { OCCUPATION_KEYS } from "../../Auth/Register/data/register.data.js";
import { UNIT_KEYS } from "./myShop.data.js";

const isText = (value) => typeof value === "string" && value.trim().length > 0;

/**
 * Copies the usable draft fields into the form values. Only title,
 * description, category and unit are filled, and only when the draft has a
 * (valid) value: a null category/unit leaves the seller's current choice.
 * Price is never filled. Returns the new values and the names it filled.
 */
export function applyDraftToValues(values, draft) {
  const next = { ...values };
  const filled = [];
  if (!draft || typeof draft !== "object") return { values: next, filled };

  if (isText(draft.title)) {
    next.title = draft.title.trim();
    filled.push("title");
  }
  if (isText(draft.description)) {
    next.description = draft.description.trim();
    filled.push("description");
  }
  if (OCCUPATION_KEYS.includes(draft.category)) {
    next.category = draft.category;
    filled.push("category");
  }
  if (UNIT_KEYS.includes(draft.unit)) {
    next.unit = draft.unit;
    filled.push("unit");
  }
  return { values: next, filled };
}

/** The draft's price range if it is usable as a hint, else null. */
export function draftPriceRange(draft) {
  const range = draft?.priceRange;
  if (!range || !Number.isInteger(range.min) || !Number.isInteger(range.max)) return null;
  if (range.min < 1 || range.min > range.max) return null;
  return { min: range.min, max: range.max };
}

/** Up to 3 non-empty photo tips. */
export function draftPhotoTips(draft) {
  return (Array.isArray(draft?.photoTips) ? draft.photoTips : []).filter(isText).slice(0, 3);
}
