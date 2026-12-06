"use client";

import { useEffect, useState } from "react";
import { deleteProduct, listMyProducts, updateProduct } from "@/lib/sellerApi";

// Loads the seller's products and runs the card actions. Hide/show and
// stock toggles update the list optimistically and roll back on failure.
export function useShopManager() {
  const [products, setProducts] = useState([]);
  const [listState, setListState] = useState("loading"); // loading | ready | error
  const [busyIds, setBusyIds] = useState([]);
  const [actionError, setActionError] = useState(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listMyProducts()
      .then((res) => {
        if (cancelled) return;
        setProducts(res.data || []);
        setListState("ready");
      })
      .catch(() => !cancelled && setListState("error"));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function reload() {
    setListState("loading");
    setReloadKey((k) => k + 1);
  }

  const setBusy = (id, busy) =>
    setBusyIds((prev) => (busy ? [...prev, id] : prev.filter((x) => x !== id)));

  async function patchOptimistic(product, changes) {
    setActionError(null);
    setBusy(product.id, true);
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, ...changes } : p)));
    try {
      const res = await updateProduct(product.id, changes);
      setProducts((prev) => prev.map((p) => (p.id === product.id ? res.data : p)));
    } catch (err) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
      setActionError(err);
    } finally {
      setBusy(product.id, false);
    }
  }

  const toggleStatus = (product) =>
    patchOptimistic(product, { status: product.status === "HIDDEN" ? "ACTIVE" : "HIDDEN" });

  const toggleStock = (product) => patchOptimistic(product, { isAvailable: !product.isAvailable });

  async function removeProduct(product) {
    setActionError(null);
    setBusy(product.id, true);
    try {
      await deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(product.id, false);
    }
  }

  return {
    products,
    listState,
    reload,
    busyIds,
    actionError,
    toggleStatus,
    toggleStock,
    removeProduct,
  };
}
