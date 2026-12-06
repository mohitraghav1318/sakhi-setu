import { Suspense } from "react";
import Marketplace from "@/features/Marketplace/Marketplace";

// Marketplace reads the filters with useSearchParams, which needs a Suspense
// boundary for the production build (next/dist/docs: use-search-params.md).
export default function MarketplacePage() {
  return (
    <Suspense fallback={null}>
      <Marketplace />
    </Suspense>
  );
}
