"use client";

import { useTranslations } from "next-intl";
import { PackageSearch, WifiOff } from "lucide-react";
import Button from "@/components/Button/Button";
import ApiErrorMessage from "@/features/MyShop/components/ApiErrorMessage/ApiErrorMessage";
import FilterBar from "./components/FilterBar/FilterBar";
import CategoryChips from "./components/CategoryChips/CategoryChips";
import ProductGrid from "./components/ProductGrid/ProductGrid";
import InfoScreen from "@/components/InfoScreen/InfoScreen";
import BuyerBanner from "./components/BuyerBanner/BuyerBanner";
import { useMarketplace } from "./hooks/useMarketplace";
import { PAGE_SIZE, hasActiveFilters } from "./data/marketplace.data";
import styles from "./Marketplace.module.scss";

// /marketplace — public product browse.
export default function Marketplace() {
  const t = useTranslations("marketplace.browse");
  const { filters, setFilters, clearFilters, status, items, total, hasMore, loadMore, loadingMore, moreError, retry } =
    useMarketplace();

  let results;
  if (status === "loading") {
    results = <ProductGrid products={[]} skeletonCount={PAGE_SIZE / 2} />;
  } else if (status === "error") {
    results = <InfoScreen icon={WifiOff} text={t("loadError")} actionText={t("retry")} onAction={retry} />;
  } else if (items.length === 0) {
    results = (
      <InfoScreen
        icon={PackageSearch}
        title={t("emptyTitle")}
        text={t("emptyText")}
        actionText={hasActiveFilters(filters) ? t("clearFilters") : undefined}
        onAction={clearFilters}
      />
    );
  } else {
    results = (
      <>
        <p className={styles.count} aria-live="polite">
          {t("resultCount", { count: total })}
        </p>
        <ProductGrid products={items} />
        <ApiErrorMessage error={moreError} />
        {hasMore && (
          <div className={styles.more}>
            <Button variant="secondary" onClick={loadMore} disabled={loadingMore} fullWidth>
              {loadingMore ? t("loadingMore") : t("loadMore")}
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>{t("title")}</h1>
          <p className={styles.pitch}>{t("pitch")}</p>
        </header>

        <FilterBar filters={filters} onChange={setFilters} />
        <CategoryChips value={filters.category} onChange={(category) => setFilters({ category })} />
        <BuyerBanner />

        <section className={styles.results} aria-busy={status === "loading"}>
          {results}
        </section>
      </div>
    </main>
  );
}
