import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { validateListingDraftInput } from "../utils/validators.js";
import { assertActiveSeller, generateListingDraft } from "../services/listingAssistant.service.js";

// POST /api/ai/listing-draft  { text, locale }  ->  { success, data: draft }
export const createListingDraft = asyncHandler(async (req, res) => {
  await assertActiveSeller(req.user.id);

  const errors = validateListingDraftInput(req.body);
  if (errors.length > 0) {
    throw new ApiError(400, "Validation failed", errors);
  }

  const draft = await generateListingDraft({
    text: req.body.text.trim(),
    locale: req.body.locale,
    userId: req.user.id,
  });

  return res.status(200).json({ success: true, data: draft });
});
