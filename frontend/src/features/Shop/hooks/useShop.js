"use client";

import { useEffect, useState } from "react";
import { getShop } from "@/lib/marketplaceApi";

// Loads GET /api/marketplace/shops/:id.
// status: "loading" | "ready" | "notFound" (404 / bad id / suspended) | "error".
export function useShop(sellerId) {
  const [reloadKey, setReloadKey] = useState(0);
  const fetchKey = `${sellerId}#${reloadKey}`;
  const [result, setResult] = useState({ key: null, shop: null, status: "loading" });

  useEffect(() => {
    let cancelled = false;
    getShop(sellerId)
      .then((res) => !cancelled && setResult({ key: fetchKey, shop: res.data, status: "ready" }))
      .catch((err) => {
        if (cancelled) return;
        const notFound = err.status === 404 || err.status === 400;
        setResult({ key: fetchKey, shop: null, status: notFound ? "notFound" : "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [sellerId, fetchKey]);

  return {
    status: result.key === fetchKey ? result.status : "loading",
    shop: result.shop,
    retry: () => setReloadKey((k) => k + 1),
  };
}
