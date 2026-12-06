import { Suspense } from "react";
import BuyRequests from "@/features/BuyRequests/BuyRequests";

// The board reads its filters with useSearchParams, which needs a Suspense
// boundary for the production build (next/dist/docs: use-search-params.md).
export default function BuyRequestBoardPage() {
  return (
    <Suspense fallback={null}>
      <BuyRequests view="board" />
    </Suspense>
  );
}
