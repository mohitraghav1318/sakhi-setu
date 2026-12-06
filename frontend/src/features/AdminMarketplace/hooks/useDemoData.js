"use client";

import { useEffect, useState } from "react";
import { getDemoDataCounts } from "@/lib/adminMarketplaceApi";

// GET /api/admin/marketplace/demo-data. Same shape as useMarketplaceStats:
// `enabled: false` sends nothing, a new `reloadKey` refetches.
export function useDemoData({ enabled = true, reloadKey = 0 } = {}) {
  const [result, setResult] = useState({ key: null, counts: null, error: null });
  const fetchKey = enabled ? String(reloadKey) : null;

  useEffect(() => {
    if (fetchKey === null) return undefined;
    let cancelled = false;
    getDemoDataCounts()
      .then((res) => !cancelled && setResult({ key: fetchKey, counts: res?.data || null, error: null }))
      .catch((err) => !cancelled && setResult((prev) => ({ key: fetchKey, counts: prev.counts, error: err })));
    return () => {
      cancelled = true;
    };
  }, [fetchKey]);

  return {
    counts: result.counts,
    error: result.error,
    isLoading: fetchKey !== null && result.key !== fetchKey && !result.counts,
  };
}
