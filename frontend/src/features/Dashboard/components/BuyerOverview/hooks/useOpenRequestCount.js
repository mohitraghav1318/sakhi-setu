"use client";

import { useEffect, useState } from "react";
import { listMyBuyRequests } from "@/lib/buyRequestApi";

// Number of the buyer's OPEN requests, or null while loading / on error.
export function useOpenRequestCount() {
  const [count, setCount] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listMyBuyRequests()
      .then((res) => !cancelled && setCount((res.data || []).filter((r) => r.status === "OPEN").length))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return count;
}
