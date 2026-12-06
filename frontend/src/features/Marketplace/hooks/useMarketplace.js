"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { listProducts } from "@/lib/marketplaceApi";
import { MARKETPLACE_PATH, PAGE_SIZE, filtersToQuery, readFilters } from "../data/marketplace.data";

const EMPTY = { items: [], page: 0, totalPages: 0, total: 0 };

// The filters live in the URL (?q=&category=&state=&district=&sort=), so a link
// can be shared and the back button works. Page 1 is loaded whenever they
// change; "Load more" appends the next page.
export function useMarketplace() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const filters = readFilters(searchParams);
  const filtersKey = JSON.stringify(filters);

  const [reloadKey, setReloadKey] = useState(0);
  const fetchKey = `${filtersKey}#${reloadKey}`;
  // `key` says which filters this result belongs to; a mismatch means "loading".
  const [result, setResult] = useState({ key: null, ...EMPTY, error: null });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listProducts({ ...JSON.parse(filtersKey), page: 1, limit: PAGE_SIZE })
      .then((res) => !cancelled && setResult({ key: fetchKey, ...res.data, error: null }))
      .catch((err) => !cancelled && setResult({ key: fetchKey, ...EMPTY, error: err }));
    return () => {
      cancelled = true;
    };
  }, [filtersKey, fetchKey]);

  let status = "ready";
  if (result.key !== fetchKey) status = "loading";
  else if (result.error) status = "error";

  function setFilters(changes, { replace = false } = {}) {
    const qs = new URLSearchParams(filtersToQuery({ ...filters, ...changes })).toString();
    const href = qs ? `${MARKETPLACE_PATH}?${qs}` : MARKETPLACE_PATH;
    setMoreError(null);
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  }

  function clearFilters() {
    setFilters({ q: "", category: "", state: "", district: "", sort: "newest" });
  }

  function retry() {
    setReloadKey((k) => k + 1);
  }

  async function loadMore() {
    if (loadingMore || status !== "ready" || result.page >= result.totalPages) return;
    const startKey = result.key;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const res = await listProducts({ ...filters, page: result.page + 1, limit: PAGE_SIZE });
      setResult((prev) => {
        if (prev.key !== startKey) return prev; // filters changed meanwhile
        const seen = new Set(prev.items.map((p) => p.id));
        const fresh = res.data.items.filter((p) => !seen.has(p.id));
        return { ...prev, ...res.data, items: [...prev.items, ...fresh] };
      });
    } catch (err) {
      setMoreError(err);
    } finally {
      setLoadingMore(false);
    }
  }

  return {
    filters,
    setFilters,
    clearFilters,
    status,
    items: status === "ready" ? result.items : [],
    total: result.total,
    hasMore: status === "ready" && result.page < result.totalPages,
    loadMore,
    loadingMore,
    moreError,
    retry,
  };
}
