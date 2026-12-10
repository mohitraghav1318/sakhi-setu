// AI Listing Assistant (Roadmap 2.1, docs/design/listing-assistant.md).
// Returns a draft only: nothing is written to Product here. The seller edits
// the draft in the product form and saves through the normal product API.
import ApiError from "../utils/ApiError.js";
import { callModel } from "./ai/aiClient.js";
import { buildListingDraftPrompt, LISTING_DRAFT_RESPONSE_SCHEMA } from "./ai/prompts/listingDraft.js";
import { LISTING_DRAFT_INVALID_MESSAGE, parseJsonResponse, sanitizeListingDraft } from "./ai/schemas.js";
import { getSellerForUser } from "./seller.service.js";

/**
 * The caller must be an SHG member (route: restrictTo) with an ACTIVE
 * SellerProfile. Reuses getSellerForUser and its messages; "no shop yet"
 * is a 403 here (not 404) because the resource is the AI action, not the shop.
 * `findSeller` is injectable for tests.
 */
export async function assertActiveSeller(userId, { findSeller = getSellerForUser } = {}) {
  try {
    return await findSeller(userId, { requireActive: true });
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) {
      throw new ApiError(403, err.message);
    }
    throw err;
  }
}

/**
 * Only the seller's product note goes to Gemini (no name, phone, shop or
 * location). `userId` is used for AiUsage logging and the window limit
 * (LISTING_DRAFT, 5 per 10 minutes) inside callModel.
 * @param {{ text: string, locale: "hi" | "en", userId: number }} input
 */
export async function generateListingDraft({ text, locale, userId }) {
  return callModel({
    feature: "LISTING_DRAFT",
    userId,
    contents: buildListingDraftPrompt({ text, locale }),
    config: {
      responseMimeType: "application/json",
      responseSchema: LISTING_DRAFT_RESPONSE_SCHEMA,
      // The model spends part of the budget on internal reasoning.
      maxOutputTokens: 2048,
      temperature: 0.4,
    },
    // Runs inside callModel, so a rejected draft is logged as INVALID_OUTPUT.
    validate: (response) => sanitizeListingDraft(parseJsonResponse(response, LISTING_DRAFT_INVALID_MESSAGE)),
  });
}
