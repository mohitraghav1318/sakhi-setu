import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import {
  getBuyRequests,
  getDemoData,
  getProducts,
  getSellers,
  getStats,
  patchBuyRequest,
  patchProduct,
  patchSeller,
  removeDemoData,
} from "../controllers/adminMarketplace.controller.js";

// Marketplace moderation: every route is ADMIN only.
const router = Router();

router.use(protect, restrictTo("ADMIN"));

router.get("/stats", getStats);
router.get("/sellers", getSellers);
router.patch("/sellers/:sellerId", patchSeller);
router.get("/products", getProducts);
router.patch("/products/:productId", patchProduct);
router.get("/buy-requests", getBuyRequests);
router.patch("/buy-requests/:requestId", patchBuyRequest);
router.get("/demo-data", getDemoData);
router.delete("/demo-data", removeDemoData);

export default router;
