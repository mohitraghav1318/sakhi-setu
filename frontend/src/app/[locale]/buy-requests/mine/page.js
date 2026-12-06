import { Suspense } from "react";
import BuyRequests from "@/features/BuyRequests/BuyRequests";

// Suspense: MyRequests reads ?posted=1 with useSearchParams.
export default function MyBuyRequestsPage() {
  return (
    <Suspense fallback={null}>
      <BuyRequests view="mine" />
    </Suspense>
  );
}
