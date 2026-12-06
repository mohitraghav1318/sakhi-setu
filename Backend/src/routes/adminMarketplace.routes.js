import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import {
  getBuyRequests,
  getProducts,
  getSellers,
  getStats,
  patchBuyRequest,
  patchProduct,
  patchSeller,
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

export default router;
