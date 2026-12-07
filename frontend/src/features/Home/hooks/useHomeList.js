"use client";

import { useEffect, useState } from "react";

// Loads one list for a home section. `load` returns a promise of the API body;
// `pick` turns that body into an array. Reloads when `key` changes; while a
// reload is in flight `isLoading` is true (derived, so no setState in the effect body).
export function useHomeList(load, pick, key = "") {
  const [result, setResult] = useState({ key: null, items: [], error: null });

  useEffect(() => {
    let cancelled = false;
    load()
      .then((body) => {
        if (!cancelled) setResult({ key, items: pick(body) || [], error: null });
      })
      .catch((err) => {
        if (!cancelled) setResult({ key, items: [], error: err });
      });
    return () => {
      cancelled = true;
    };
    // `load` and `pick` are recreated each render; `key` is what decides a reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const isLoading = result.key !== key;
  return { items: isLoading ? [] : result.items, isLoading, error: isLoading ? null : result.error };
}
