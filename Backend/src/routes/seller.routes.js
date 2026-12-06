import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import { imageUploadLimiter } from "../middleware/rateLimiter.js";
import { uploadImages } from "../middleware/uploadImages.js";
import {
  createMyProduct,
  createProfile,
  deleteMyProduct,
  deleteMyProductImage,
  getMyProduct,
  getMyProfile,
  listMyInquiries,
  listMyProducts,
  updateMyInquiry,
  updateMyProduct,
  updateMyProfile,
  uploadMyProductImages,
} from "../controllers/seller.controller.js";

const router = Router();

// Only SHG members can be sellers; ADMIN and BUYER get 403 on every seller route.
router.use(protect, restrictTo("SHG_MEMBER"));

router.post("/profile", createProfile);
router.get("/profile/me", getMyProfile);
router.patch("/profile/me", updateMyProfile);

router.get("/products", listMyProducts);
router.post("/products", createMyProduct);
router.get("/products/:productId", getMyProduct);
router.patch("/products/:productId", updateMyProduct);
router.delete("/products/:productId", deleteMyProduct);

router.post("/products/:productId/images", imageUploadLimiter, uploadImages, uploadMyProductImages);
router.delete("/products/:productId/images/:imageId", deleteMyProductImage);

router.get("/inquiries", listMyInquiries);
router.patch("/inquiries/:inquiryId", updateMyInquiry);

export default router;
