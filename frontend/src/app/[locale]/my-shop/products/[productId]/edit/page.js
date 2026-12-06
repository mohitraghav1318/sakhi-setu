import ProductEditor from "@/features/MyShop/components/ProductEditor/ProductEditor";

export default async function EditProductPage({ params, searchParams }) {
  const { productId } = await params;
  const { photosFailed } = await searchParams;

  return <ProductEditor productId={productId} photosFailed={photosFailed === "1"} />;
}
