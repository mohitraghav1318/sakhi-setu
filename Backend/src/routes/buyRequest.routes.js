import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import { buyRequestLimiter } from "../middleware/rateLimiter.js";
import {
  getBuyRequest,
  listBuyRequestBoard,
  listLatestBuyRequests,
  listMine,
  patchBuyRequest,
  postBuyRequest,
} from "../controllers/buyRequest.controller.js";

// Buyers post requests; SHG members (and the admin) browse the board and see the buyer's phone.
const router = Router();

// Public teaser for the home page (no buyer data). Must stay above `protect`.
router.get("/latest", listLatestBuyRequests);

router.use(protect);

router.post("/", restrictTo("BUYER"), buyRequestLimiter, postBuyRequest);
router.get("/mine", restrictTo("BUYER"), listMine);
router.get("/", restrictTo("SHG_MEMBER", "ADMIN"), listBuyRequestBoard);
router.get("/:requestId", restrictTo("SHG_MEMBER", "ADMIN", "BUYER"), getBuyRequest);
router.patch("/:requestId", restrictTo("BUYER"), patchBuyRequest);

export default router;
