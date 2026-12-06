"use client";

import { useTranslations } from "next-intl";
import Input from "@/components/Input/Input";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { OCCUPATION_KEYS, STATE_KEYS } from "@/features/Auth/Register/data/register.data";
import { useDebouncedText } from "@/features/Marketplace/components/FilterBar/hooks/useDebouncedText";
import styles from "./Board.module.scss";

// Search and district are debounced; category and state apply at once.
export default function BoardFilters({ filters, onChange }) {
  const t = useTranslations("buyRequests.board");
  const tStates = useTranslations("states");
  const tOccupations = useTranslations("occupations");
  const [search, setSearch] = useDebouncedText(filters.q, (q) => onChange({ q }, { replace: true }));
  const [district, setDistrict] = useDebouncedText(filters.district, (value) =>
    onChange({ district: value }, { replace: true }),
  );

  const stateOptions = [
    { value: "", label: t("allStates") },
    ...STATE_KEYS.map((key) => ({ value: key, label: tStates(key) })),
  ];

  return (
    <div className={styles.filters} role="search">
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
      <div className={styles.filterRow}>
        <div className={styles.field}>
          <label htmlFor="category" className={styles.label}>
            {t("category")}
          </label>
          <select
            id="category"
            name="category"
            className={styles.select}
            value={filters.category}
            onChange={(e) => onChange({ category: e.target.value })}
          >
            <option value="">{t("allCategories")}</option>
            {OCCUPATION_KEYS.map((key) => (
              <option key={key} value={key}>
                {tOccupations(key)}
              </option>
            ))}
          </select>
        </div>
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
      </div>
    </div>
  );
}
