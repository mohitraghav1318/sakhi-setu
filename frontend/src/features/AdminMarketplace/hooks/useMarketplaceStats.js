"use client";

import { useEffect, useState } from "react";
import { getMarketplaceStats } from "@/lib/adminMarketplaceApi";

// GET /api/admin/marketplace/stats. `enabled: false` sends nothing (ADMIN only).
// `reloadKey` refetches (after a moderation action).
export function useMarketplaceStats({ enabled = true, reloadKey = 0 } = {}) {
  const [result, setResult] = useState({ key: null, stats: null, error: null });
  const fetchKey = enabled ? String(reloadKey) : null;

  useEffect(() => {
    if (fetchKey === null) return undefined;
    let cancelled = false;
    getMarketplaceStats()
      .then((res) => !cancelled && setResult({ key: fetchKey, stats: res?.data || null, error: null }))
      .catch((err) => !cancelled && setResult((prev) => ({ key: fetchKey, stats: prev.stats, error: err })));
    return () => {
      cancelled = true;
    };
  }, [fetchKey]);

  return {
    stats: result.stats,
    error: result.error,
    isLoading: fetchKey !== null && result.key !== fetchKey && !result.stats,
  };
}
