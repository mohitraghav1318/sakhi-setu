import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import "dotenv/config";
import prisma from "../src/config/db.js";
import { isCloudinaryConfigured } from "../src/config/cloudinary.js";
import { deleteImage } from "../src/services/upload.service.js";

// Removes the disposable marketplace test users (Phases 1-4) and everything that cascades from them.
// DRY RUN by default: prints what WOULD be deleted. Deletes only with --confirm.
// Usage (from Backend/):
//   node scripts/cleanupTestData.js            # dry run
//   node scripts/cleanupTestData.js --confirm  # delete Cloudinary images, then the DB rows
//
// Target pattern (the only one used by the Phase 1-4 reports):
//   mkt-test-<name>+<yyyymmdd>@example.com
//   e.g. mkt-test-seller+20261206@example.com, mkt-test-buyer3+20261206@example.com (Playwright buyer)
// Never touched: any ADMIN, user 30 (Mohit's own shop "Ctrl Fc"), any user not matching the pattern.

const CONFIRM = process.argv.includes("--confirm");
const TEST_EMAIL_PATTERN = /^mkt-test-[a-z0-9-]*\+\d{8}@example\.com$/i;
const PROTECTED_USER_IDS = [30];

const TABLES = ["user", "sellerProfile", "product", "productImage", "inquiry", "buyRequest", "enrollment", "post", "comment"];

async function tableCounts() {
  const counts = await prisma.$transaction(TABLES.map((table) => prisma[table].count()));
  return Object.fromEntries(TABLES.map((table, i) => [table, counts[i]]));
}

function printCounts(label, counts) {
  console.log(`\n${label}`);
  for (const table of TABLES) console.log(`  ${table.padEnd(14)} ${counts[table]}`);
}

const isProtected = (user) => user.role === "ADMIN" || PROTECTED_USER_IDS.includes(user.id);

async function main() {
  console.log(`cleanupTestData: ${CONFIRM ? "CONFIRM (will delete)" : "DRY RUN (nothing is deleted; pass --confirm to delete)"}`);
  console.log(`Target pattern: ${TEST_EMAIL_PATTERN}`);

  const users = await prisma.user.findMany({
    orderBy: { id: "asc" },
    select: { id: true, email: true, name: true, role: true },
  });
  const targets = users.filter((u) => TEST_EMAIL_PATTERN.test(u.email) && !isProtected(u));
  const protectedUsers = users.filter((u) => !targets.includes(u));

  console.log(`\nPROTECTED (never touched): ${protectedUsers.length} users`);
  for (const u of protectedUsers) {
    const why = u.role === "ADMIN" ? "ADMIN" : PROTECTED_USER_IDS.includes(u.id) ? "protected id (Ctrl Fc)" : "no pattern match";
    console.log(`  #${u.id} ${u.role} ${u.email}  [${why}]`);
  }

  if (targets.length === 0) {
    console.log("\nNo test users match. Nothing to do.");
    return;
  }

  const targetIds = targets.map((u) => u.id);
  const sellers = await prisma.sellerProfile.findMany({
    where: { userId: { in: targetIds } },
    select: { id: true, userId: true, shopName: true },
  });
  const sellerIds = sellers.map((s) => s.id);
  const [products, images, inquiries, buyRequests, enrollments, posts, comments, commentsOnTheirPosts] =
    await Promise.all([
      prisma.product.findMany({ where: { sellerId: { in: sellerIds } }, select: { id: true, title: true, status: true } }),
      prisma.productImage.findMany({
        where: { product: { sellerId: { in: sellerIds } } },
        select: { id: true, productId: true, publicId: true },
      }),
      prisma.inquiry.findMany({ where: { sellerId: { in: sellerIds } }, select: { id: true } }),
      prisma.buyRequest.findMany({ where: { buyerId: { in: targetIds } }, select: { id: true, title: true, status: true } }),
      prisma.enrollment.count({ where: { userId: { in: targetIds } } }),
      prisma.post.count({ where: { authorId: { in: targetIds } } }),
      prisma.comment.count({ where: { authorId: { in: targetIds } } }),
      prisma.comment.count({ where: { post: { authorId: { in: targetIds } }, authorId: { notIn: targetIds } } }),
    ]);

  console.log(`\nTARGETED test users: ${targets.length}`);
  for (const u of targets) {
    const shop = sellers.find((s) => s.userId === u.id);
    console.log(`  #${u.id} ${u.role} ${u.email}${shop ? `  (shop #${shop.id} "${shop.shopName}")` : ""}`);
  }
  console.log("\nWOULD DELETE (cascade from those users):");
  console.log(`  sellerProfile  ${sellers.length}  ids: ${sellerIds.join(", ") || "-"}`);
  console.log(`  product        ${products.length}  ids: ${products.map((p) => p.id).join(", ") || "-"}`);
  console.log(`  productImage   ${images.length}  (each also deleted from Cloudinary first)`);
  for (const img of images) console.log(`      image #${img.id} (product ${img.productId}) ${img.publicId}`);
  console.log(`  inquiry        ${inquiries.length}  (sent to the test shops)`);
  console.log(`  buyRequest     ${buyRequests.length}  ids: ${buyRequests.map((r) => r.id).join(", ") || "-"}`);
  console.log(`  enrollment     ${enrollments}`);
  console.log(`  post           ${posts}`);
  console.log(`  comment        ${comments} by test users + ${commentsOnTheirPosts} by others on test users' posts`);

  printCounts("Counts BEFORE:", await tableCounts());

  if (!CONFIRM) {
    console.log("\nDRY RUN: nothing was deleted. Re-run with --confirm to delete.");
    return;
  }

  if (images.length > 0 && !isCloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured; refusing to delete rows and orphan the images.");
  }
  for (const img of images) {
    const result = await deleteImage(img.publicId);
    console.log(`  Cloudinary ${img.publicId}: ${result?.result ?? "failed"}`);
  }

  // Cascades: SellerProfile -> Product -> ProductImage, Inquiry; BuyRequest; Enrollment; Post -> Comment; Comment.
  const deleted = await prisma.user.deleteMany({
    where: { id: { in: targetIds, notIn: PROTECTED_USER_IDS }, role: { not: "ADMIN" } },
  });
  console.log(`\nDeleted ${deleted.count} users (and their cascading rows).`);

  printCounts("Counts AFTER:", await tableCounts());
}

try {
  await main();
} catch (err) {
  console.error("cleanupTestData failed:", err?.message || err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
