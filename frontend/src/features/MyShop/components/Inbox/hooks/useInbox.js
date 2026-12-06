"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { listMyInquiries, updateInquiryStatus } from "@/lib/sellerApi";
import { absoluteUrl, shopPath } from "@/features/Marketplace/data/marketplace.data";

// Loads the inbox for the chosen status filter and runs the status actions.
// A status change updates the list and the badge at once, rolls back on error,
// and asks the badge to re-check the real count afterwards.
export function useInbox({ sellerId, onCountAdjust, onCountRefresh }) {
  const locale = useLocale();
  const [filter, setFilter] = useState(""); // "" = all
  const [reloadKey, setReloadKey] = useState(0);
  const fetchKey = `${filter}#${reloadKey}`;
  const [result, setResult] = useState({ key: null, items: [], loadedAt: 0, error: null });
  const [busyIds, setBusyIds] = useState([]);
  const [actionError, setActionError] = useState(null);
  const [copyState, setCopyState] = useState("idle"); // idle | copied | failed

  useEffect(() => {
    let cancelled = false;
    listMyInquiries(filter)
      .then((res) => !cancelled && setResult({ key: fetchKey, items: res.data || [], loadedAt: Date.now(), error: null }))
      .catch((err) => !cancelled && setResult({ key: fetchKey, items: [], loadedAt: Date.now(), error: err }));
    return () => {
      cancelled = true;
    };
  }, [filter, fetchKey]);

  let status = "ready";
  if (result.key !== fetchKey) status = "loading";
  else if (result.error) status = "error";

  const setBusy = (id, busy) => setBusyIds((prev) => (busy ? [...prev, id] : prev.filter((x) => x !== id)));

  // Applies `inquiry` (with its status) to the list; drops it if it no longer matches the filter.
  const applyToList = (items, inquiry) =>
    filter && inquiry.status !== filter
      ? items.filter((i) => i.id !== inquiry.id)
      : items.map((i) => (i.id === inquiry.id ? inquiry : i));

  async function changeStatus(inquiry, nextStatus) {
    const before = result.items;
    const delta = (nextStatus === "NEW" ? 1 : 0) - (inquiry.status === "NEW" ? 1 : 0);
    setActionError(null);
    setBusy(inquiry.id, true);
    setResult((prev) => ({ ...prev, items: applyToList(prev.items, { ...inquiry, status: nextStatus }) }));
    onCountAdjust(delta);
    try {
      const res = await updateInquiryStatus(inquiry.id, nextStatus);
      setResult((prev) => ({ ...prev, items: applyToList(prev.items, res.data) }));
      onCountRefresh();
    } catch (err) {
      setResult((prev) => ({ ...prev, items: before }));
      onCountAdjust(-delta);
      setActionError(err);
    } finally {
      setBusy(inquiry.id, false);
    }
  }

  const shopUrl = () => absoluteUrl(locale, shopPath(sellerId));

  function copyShopLink() {
    const url = shopUrl();
    if (!navigator.clipboard) {
      setCopyState("failed");
      return;
    }
    navigator.clipboard
      .writeText(url)
      .then(() => setCopyState("copied"))
      .catch(() => setCopyState("failed"));
  }

  return {
    locale,
    filter,
    setFilter: (value) => {
      setActionError(null);
      setFilter(value);
    },
    status,
    items: status === "ready" ? result.items : [],
    loadedAt: result.loadedAt,
    retry: () => setReloadKey((k) => k + 1),
    busyIds,
    actionError,
    changeStatus,
    copyState,
    copyShopLink,
    shopUrl,
  };
}
