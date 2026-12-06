import Shop from "@/features/Shop/Shop";

// Next 16: `params` is a Promise (same as courses/[courseId]/page.js).
export default async function ShopPage({ params }) {
  const { sellerId } = await params;

  return <Shop sellerId={sellerId} />;
}
