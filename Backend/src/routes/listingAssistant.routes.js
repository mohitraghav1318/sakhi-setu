import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import { aiBurstLimiter } from "../middleware/rateLimiter.js";
import { createListingDraft } from "../controllers/listingAssistant.controller.js";

// User-facing AI features (mounted at /api/ai). Admin AI stays at /api/admin/ai.
const router = Router();

// SHG members only (ADMIN/BUYER -> 403); the controller also requires an
// ACTIVE shop. The window limit (LISTING_DRAFT, 5 / 10 min) is in callModel.
router.post("/listing-draft", protect, restrictTo("SHG_MEMBER"), aiBurstLimiter, createListingDraft);

export default router;
