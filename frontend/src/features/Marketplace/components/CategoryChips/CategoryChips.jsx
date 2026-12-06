"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { listCategories } from "@/lib/marketplaceApi";
import styles from "./CategoryChips.module.scss";

// "All" + one chip per category that has products (from GET /categories).
// Scrolls sideways on phones. If the list fails to load the chips are just skipped.
export default function CategoryChips({ value, onChange }) {
  const t = useTranslations("marketplace.browse");
  const tOccupations = useTranslations("occupations");
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let cancelled = false;
    listCategories()
      .then((res) => !cancelled && setCategories(res.data || []))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const chips = [{ category: "", label: t("allCategories") }].concat(
    categories.map((c) => ({ category: c.category, label: tOccupations(c.category), count: c.count })),
  );
  // Keep a category from a shared link visible even if it has no products now.
  if (value && !categories.some((c) => c.category === value) && tOccupations.has(value)) {
    chips.push({ category: value, label: tOccupations(value), count: 0 });
  }

  return (
    <div className={styles.scroller} role="group" aria-label={t("categoriesLabel")}>
      {chips.map((chip) => {
        const active = chip.category === value;
        return (
          <button
            key={chip.category || "all"}
            type="button"
            className={`${styles.chip} ${active ? styles.active : ""}`}
            aria-pressed={active}
            onClick={() => onChange(chip.category)}
          >
            {chip.label}
            {chip.count !== undefined && <span className={styles.count}>{chip.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
