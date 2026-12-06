"use client";

import { useEffect, useState } from "react";
import { listMyBuyRequests, updateBuyRequestStatus } from "@/lib/buyRequestApi";

// Loads the buyer's own requests. Close/Reopen changes the card at once and
// rolls back if the API refuses (e.g. the 20-open cap on reopen).
export function useMyRequests() {
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, items: [], loadedAt: 0, error: null });
  const [busyIds, setBusyIds] = useState([]);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listMyBuyRequests()
      .then((res) => !cancelled && setResult({ key: reloadKey, items: res.data || [], loadedAt: Date.now(), error: null }))
      .catch((err) => !cancelled && setResult({ key: reloadKey, items: [], loadedAt: Date.now(), error: err }));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  let status = "ready";
  if (result.key !== reloadKey) status = "loading";
  else if (result.error) status = "error";

  const setBusy = (id, busy) => setBusyIds((prev) => (busy ? [...prev, id] : prev.filter((x) => x !== id)));
  const replaceItem = (item) =>
    setResult((prev) => ({ ...prev, items: prev.items.map((i) => (i.id === item.id ? item : i)) }));

  async function toggleStatus(request) {
    const next = request.status === "OPEN" ? "CLOSED" : "OPEN";
    setActionError(null);
    setBusy(request.id, true);
    replaceItem({ ...request, status: next });
    try {
      const res = await updateBuyRequestStatus(request.id, next);
      replaceItem(res.data);
    } catch (err) {
      replaceItem(request);
      setActionError(err);
    } finally {
      setBusy(request.id, false);
    }
  }

  return {
    status,
    items: status === "ready" ? result.items : [],
    loadedAt: result.loadedAt,
    retry: () => setReloadKey((k) => k + 1),
    busyIds,
    actionError,
    toggleStatus,
  };
}
