"use client";

import { useTranslations } from "next-intl";
import Input from "@/components/Input/Input";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { STATE_KEYS } from "@/features/Auth/Register/data/register.data";
import { SORT_OPTIONS } from "../../data/marketplace.data";
import { useDebouncedText } from "./hooks/useDebouncedText";
import styles from "./FilterBar.module.scss";

// Search (debounced), state, district (debounced) and sort.
export default function FilterBar({ filters, onChange }) {
  const t = useTranslations("marketplace.browse");
  const tStates = useTranslations("states");
  const [search, setSearch] = useDebouncedText(filters.q, (q) => onChange({ q }, { replace: true }));
  const [district, setDistrict] = useDebouncedText(filters.district, (value) =>
    onChange({ district: value }, { replace: true }),
  );

  const stateOptions = [
    { value: "", label: t("allStates") },
    ...STATE_KEYS.map((key) => ({ value: key, label: tStates(key) })),
  ];

  return (
    <div className={styles.bar} role="search">
      <div className={styles.search}>
        <Input
          label={t("searchLabel")}
          name="q"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("searchPlaceholder")}
          maxLength={100}
          autoComplete="off"
        />
      </div>
      <div className={styles.row}>
        <SearchableSelect
          name="state"
          label={t("state")}
          placeholder={t("allStates")}
          value={filters.state}
          onChange={(value) => onChange({ state: value })}
          options={stateOptions}
        />
        <Input
          label={t("district")}
          name="district"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder={t("districtPlaceholder")}
          maxLength={100}
        />
        <div className={styles.field}>
          <label htmlFor="sort" className={styles.label}>
            {t("sort")}
          </label>
          <select
            id="sort"
            name="sort"
            className={styles.select}
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value })}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
