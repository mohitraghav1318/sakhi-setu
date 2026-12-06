import { Router } from "express";
import { inquiryLimiter } from "../middleware/rateLimiter.js";
import {
  getProduct,
  getShop,
  listCategories,
  listProducts,
  postInquiry,
} from "../controllers/marketplace.controller.js";

// Public: no `protect`. Only ACTIVE products of ACTIVE sellers are ever returned.
const router = Router();

router.get("/products", listProducts);
router.get("/products/:productId", getProduct);
router.get("/shops/:sellerId", getShop);
router.get("/categories", listCategories);
router.post("/inquiries", inquiryLimiter, postInquiry);

export default router;
