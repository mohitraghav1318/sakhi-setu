import prisma from "../config/db.js";
import ApiError from "../utils/ApiError.js";
import { isCloudinaryConfigured } from "../config/cloudinary.js";
import { deleteImage } from "./upload.service.js";

// Demo data (scripts/seedDemoData.js) is identified ONLY by the user's email domain.
// Shared by the admin "Delete all demo data" button and `seedDemoData.js --reset`.
export const DEMO_EMAIL_DOMAIN = "@demo-lms.in";
export const DEMO_IMAGE_FOLDER = "lms/demo";

// The ADMIN is excluded even if someone gives it a demo-looking email.
const DEMO_USER_WHERE = { email: { endsWith: DEMO_EMAIL_DOMAIN }, role: { not: "ADMIN" } };
const demoSellerWhere = { user: DEMO_USER_WHERE };

export async function getDemoDataCounts() {
  const [users, shops, products, images, inquiries, buyRequests, enrollments, posts, comments] =
    await prisma.$transaction([
      prisma.user.count({ where: DEMO_USER_WHERE }),
      prisma.sellerProfile.count({ where: demoSellerWhere }),
      prisma.product.count({ where: { seller: demoSellerWhere } }),
      prisma.productImage.count({ where: { product: { seller: demoSellerWhere } } }),
      prisma.inquiry.count({ where: { seller: demoSellerWhere } }),
      prisma.buyRequest.count({ where: { buyer: DEMO_USER_WHERE } }),
      prisma.enrollment.count({ where: { user: DEMO_USER_WHERE } }),
      prisma.post.count({ where: { author: DEMO_USER_WHERE } }),
      // Comments that go away with the demo users: their own + any comment on a demo user's post.
      prisma.comment.count({ where: { OR: [{ author: DEMO_USER_WHERE }, { post: { author: DEMO_USER_WHERE } }] } }),
    ]);
  return { users, shops, products, images, inquiries, buyRequests, enrollments, posts, comments };
}

// Deletes every demo product image from Cloudinary, then the demo users (everything else cascades:
// shop -> products -> images/inquiries, buy requests, enrollments, posts -> comments, comments).
// Returns the counts that were deleted. Non-demo users and the ADMIN are never matched.
export async function deleteDemoData() {
  const counts = await getDemoDataCounts();
  if (counts.users === 0) return counts;

  const images = await prisma.productImage.findMany({
    where: { product: { seller: demoSellerWhere } },
    select: { publicId: true },
  });
  if (images.length > 0 && !isCloudinaryConfigured()) {
    // Refuse rather than orphan the images in Cloudinary.
    throw new ApiError(503, "Image upload is not configured.");
  }
  for (const { publicId } of images) {
    await deleteImage(publicId); // logs and never throws
  }

  await prisma.user.deleteMany({ where: DEMO_USER_WHERE });
  return counts;
}
