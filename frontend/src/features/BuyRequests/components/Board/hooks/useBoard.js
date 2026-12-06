"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { listBuyRequestBoard } from "@/lib/buyRequestApi";
import { BOARD_PATH, PAGE_SIZE, boardFiltersToQuery, readBoardFilters } from "../../../data/buyRequests.data";

const EMPTY = { items: [], page: 0, totalPages: 0, total: 0 };

// Same pattern as the marketplace: filters live in the URL, page 1 loads when
// they change, "Load more" appends. Only mounted after the role gate passed.
export function useBoard() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const filters = readBoardFilters(searchParams);
  const filtersKey = JSON.stringify(filters);

  const [reloadKey, setReloadKey] = useState(0);
  const fetchKey = `${filtersKey}#${reloadKey}`;
  const [result, setResult] = useState({ key: null, ...EMPTY, loadedAt: 0, error: null });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listBuyRequestBoard({ ...JSON.parse(filtersKey), page: 1, limit: PAGE_SIZE })
      .then((res) => !cancelled && setResult({ key: fetchKey, ...res.data, loadedAt: Date.now(), error: null }))
      .catch((err) => !cancelled && setResult({ key: fetchKey, ...EMPTY, loadedAt: Date.now(), error: err }));
    return () => {
      cancelled = true;
    };
  }, [filtersKey, fetchKey]);

  let status = "ready";
  if (result.key !== fetchKey) status = "loading";
  else if (result.error?.status === 403) status = "forbidden";
  else if (result.error) status = "error";

  function setFilters(changes, { replace = false } = {}) {
    const qs = new URLSearchParams(boardFiltersToQuery({ ...filters, ...changes })).toString();
    const href = qs ? `${BOARD_PATH}?${qs}` : BOARD_PATH;
    setMoreError(null);
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  }

  function clearFilters() {
    setFilters({ q: "", category: "", state: "", district: "" });
  }

  async function loadMore() {
    if (loadingMore || status !== "ready" || result.page >= result.totalPages) return;
    const startKey = result.key;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const res = await listBuyRequestBoard({ ...filters, page: result.page + 1, limit: PAGE_SIZE });
      setResult((prev) => {
        if (prev.key !== startKey) return prev;
        const seen = new Set(prev.items.map((r) => r.id));
        return { ...prev, ...res.data, items: [...prev.items, ...res.data.items.filter((r) => !seen.has(r.id))] };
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
    hasFilters: Object.keys(boardFiltersToQuery(filters)).length > 0,
    status,
    items: status === "ready" ? result.items : [],
    total: result.total,
    loadedAt: result.loadedAt,
    hasMore: status === "ready" && result.page < result.totalPages,
    loadMore,
    loadingMore,
    moreError,
    retry: () => setReloadKey((k) => k + 1),
  };
}
