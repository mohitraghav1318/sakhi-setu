"use client";

import { useEffect, useState } from "react";
import { listProducts } from "@/lib/marketplaceApi";

export const SKILL_PRODUCTS_LIMIT = 4;

// Up to 4 public products in the course's category. Any failure just means
// "no products", so the course page never breaks because of the marketplace.
export function useSkillProducts(category) {
  const [result, setResult] = useState({ category: null, items: [] });

  useEffect(() => {
    if (!category) return undefined;
    let cancelled = false;
    listProducts({ category, limit: SKILL_PRODUCTS_LIMIT })
      .then((res) => !cancelled && setResult({ category, items: res?.data?.items || [] }))
      .catch(() => !cancelled && setResult({ category, items: [] }));
    return () => {
      cancelled = true;
    };
  }, [category]);

  return result.category === category ? result.items : [];
}
