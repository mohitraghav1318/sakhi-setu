"use client";

import { useCallback, useEffect, useState } from "react";
import { ADMIN_PAGE_SIZE } from "../data/adminMarketplace.data";

const EMPTY = { items: [], page: 0, totalPages: 0, total: 0 };

// One paginated admin list: search `q` + `status` filter, "Load more", and a
// per-row status change that replaces the row with the API's answer.
export function useAdminList({ fetchPage, changeStatus, onChanged }) {
  const [filters, setFiltersState] = useState({ q: "", status: "" });
  const [reloadCount, setReloadCount] = useState(0);
  const fetchKey = `${filters.q}|${filters.status}|${reloadCount}`;
  const [result, setResult] = useState({ key: null, ...EMPTY, error: null });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(null);
  const [busyIds, setBusyIds] = useState([]);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchPage({ ...filters, page: 1, limit: ADMIN_PAGE_SIZE })
      .then((res) => !cancelled && setResult({ key: fetchKey, ...res.data, error: null }))
      .catch((err) => !cancelled && setResult({ key: fetchKey, ...EMPTY, error: err }));
    return () => {
      cancelled = true;
    };
    // fetchKey covers filters + reloads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey, fetchPage]);

  const setFilter = useCallback((name, value) => {
    setFiltersState((prev) => (prev[name] === value ? prev : { ...prev, [name]: value }));
    setMoreError(null);
    setActionError(null);
  }, []);

  async function loadMore() {
    setLoadingMore(true);
    setMoreError(null);
    try {
      const res = await fetchPage({ ...filters, page: result.page + 1, limit: ADMIN_PAGE_SIZE });
      setResult((prev) => {
        const seen = new Set(prev.items.map((item) => item.id));
        return { ...prev, ...res.data, items: [...prev.items, ...res.data.items.filter((i) => !seen.has(i.id))] };
      });
    } catch (err) {
      setMoreError(err);
    } finally {
      setLoadingMore(false);
    }
  }

  async function setStatus(item, status) {
    setBusyIds((prev) => [...prev, item.id]);
    setActionError(null);
    try {
      const res = await changeStatus(item.id, status);
      setResult((prev) => ({
        ...prev,
        // REMOVED products leave the admin list.
        items:
          status === "REMOVED"
            ? prev.items.filter((i) => i.id !== item.id)
            : prev.items.map((i) => (i.id === item.id ? { ...i, ...res.data } : i)),
        total: status === "REMOVED" ? prev.total - 1 : prev.total,
      }));
      onChanged?.();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusyIds((prev) => prev.filter((id) => id !== item.id));
    }
  }

  const isLoading = result.key !== fetchKey;
  return {
    filters,
    setFilter,
    items: isLoading ? [] : result.items,
    total: result.total,
    isLoading,
    loadError: isLoading ? null : result.error,
    hasMore: !isLoading && result.page < result.totalPages,
    loadingMore,
    moreError,
    loadMore,
    retry: () => setReloadCount((n) => n + 1),
    busyIds,
    actionError,
    setStatus,
  };
}
