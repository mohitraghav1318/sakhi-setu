"use client";

import { useEffect, useState } from "react";
import { listBuyRequestBoard } from "@/lib/buyRequestApi";

const SHOW = 2;
const FETCH = 12;

// Up to 2 open board requests for an SHG member: her district first, then her occupation
// as category, then the newest. Filtering is client-side on what the board endpoint returns.
export function useBuyerNeeds(user) {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const district = user?.district || "";
  const occupation = user?.occupation || "";

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [local, newest] = await Promise.all([
          district ? listBuyRequestBoard({ district, limit: FETCH }) : Promise.resolve(null),
          listBuyRequestBoard({ limit: FETCH }),
        ]);
        const rank = (req) => (req.category === occupation ? 0 : 1);
        const localItems = [...(local?.data?.items || [])].sort((a, b) => rank(a) - rank(b));
        const newestItems = [...(newest?.data?.items || [])].sort((a, b) => rank(a) - rank(b));
        const seen = new Set();
        const picked = [];
        for (const req of [...localItems, ...newestItems]) {
          if (seen.has(req.id)) continue;
          seen.add(req.id);
          picked.push(req);
          if (picked.length === SHOW) break;
        }
        if (!cancelled) setItems(picked);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [district, occupation]);

  return { items, isLoading, error };
}
