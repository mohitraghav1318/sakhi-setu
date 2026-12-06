"use client";

import { useState } from "react";
import { getMySellerProfile } from "@/lib/sellerApi";

// The "new messages" badge. Changed optimistically by the inbox (`adjust`),
// then corrected from GET /profile/me (`refresh`).
export function useInquiryCount(initial) {
  const [count, setCount] = useState(initial ?? 0);

  const adjust = (delta) => setCount((c) => Math.max(0, c + delta));

  function refresh() {
    getMySellerProfile()
      .then((res) => {
        const value = res?.data?.newInquiryCount;
        if (typeof value === "number") setCount(value);
      })
      .catch(() => {});
  }

  return { count, adjust, refresh };
}
