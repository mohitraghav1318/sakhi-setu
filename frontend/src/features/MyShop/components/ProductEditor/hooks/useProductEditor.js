"use client";

import { useEffect, useState } from "react";
import { getMyProduct } from "@/lib/sellerApi";

// Loads the product for the edit page once the seller gate is "ready".
// productId is undefined on the "new" page (nothing to load).
export function useProductEditor(productId, enabled) {
  const [product, setProduct] = useState(null);
  const [loadState, setLoadState] = useState(productId ? "loading" : "ready");
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!productId || !enabled) return;
    let cancelled = false;
    getMyProduct(productId)
      .then((res) => {
        if (cancelled) return;
        setProduct(res.data);
        setLoadState("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err);
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [productId, enabled, reloadKey]);

  function reload() {
    setLoadState("loading");
    setReloadKey((k) => k + 1);
  }

  return { product, loadState, loadError, reload };
}
