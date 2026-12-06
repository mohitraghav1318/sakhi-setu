import ProductDetail from "@/features/ProductDetail/ProductDetail";

// Next 16: `params` is a Promise (same as courses/[courseId]/page.js).
export default async function ProductDetailPage({ params }) {
  const { productId } = await params;

  return <ProductDetail productId={productId} />;
}
