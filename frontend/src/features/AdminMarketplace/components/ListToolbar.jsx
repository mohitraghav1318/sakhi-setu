"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { useDebouncedText } from "@/features/Marketplace/components/FilterBar/hooks/useDebouncedText";
import { STATUS_FILTERS } from "../data/adminMarketplace.data";
import styles from "../AdminMarketplace.module.scss";

// Search box (debounced) + status filter for one tab.
export default function ListToolbar({ tab, filters, setFilter, total, isLoading }) {
  const t = useTranslations("adminMarketplace");
  const commitQ = useCallback((value) => setFilter("q", value), [setFilter]);
  const [text, setText] = useDebouncedText(filters.q, commitQ);

  return (
    <div className={styles.toolbar}>
      <label className={styles.searchBox}>
        <Search size={18} className={styles.searchIcon} aria-hidden="true" />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(`search.${tab}`)}
          aria-label={t(`search.${tab}`)}
          className={styles.searchInput}
        />
      </label>
      <select
        value={filters.status}
        onChange={(e) => setFilter("status", e.target.value)}
        className={styles.select}
        aria-label={t("statusFilter")}
      >
        {STATUS_FILTERS[tab].map((status) => (
          <option key={status || "all"} value={status}>
            {status ? t(`status.${status}`) : t("allStatuses")}
          </option>
        ))}
      </select>
      {!isLoading && <span className={styles.count}>{t("total", { count: total })}</span>}
    </div>
  );
}
