"use client";

import { useEffect, useState } from "react";
import { getProduct } from "@/lib/marketplaceApi";

// Loads GET /api/marketplace/products/:id.
// status: "loading" | "ready" | "notFound" (404 or a bad id) | "error".
export function useProductDetail(productId) {
  const [reloadKey, setReloadKey] = useState(0);
  const fetchKey = `${productId}#${reloadKey}`;
  const [result, setResult] = useState({ key: null, product: null, status: "loading" });

  useEffect(() => {
    let cancelled = false;
    getProduct(productId)
      .then((res) => !cancelled && setResult({ key: fetchKey, product: res.data, status: "ready" }))
      .catch((err) => {
        if (cancelled) return;
        const notFound = err.status === 404 || err.status === 400;
        setResult({ key: fetchKey, product: null, status: notFound ? "notFound" : "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [productId, fetchKey]);

  return {
    status: result.key === fetchKey ? result.status : "loading",
    product: result.product,
    retry: () => setReloadKey((k) => k + 1),
  };
}
