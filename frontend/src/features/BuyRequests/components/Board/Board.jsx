"use client";

import { useTranslations } from "next-intl";
import { Inbox, ShieldAlert, WifiOff } from "lucide-react";
import Button from "@/components/Button/Button";
import ApiErrorMessage from "@/features/MyShop/components/ApiErrorMessage/ApiErrorMessage";
import InfoScreen from "@/features/Marketplace/components/InfoScreen/InfoScreen";
import BoardFilters from "./BoardFilters";
import RequestCard from "./RequestCard";
import { useBoard } from "./hooks/useBoard";
import styles from "./Board.module.scss";

// /buy-requests — what buyers want, for SHG members (and the admin).
export default function Board() {
  const t = useTranslations("buyRequests.board");
  const tCommon = useTranslations("buyRequests");
  const { filters, setFilters, clearFilters, hasFilters, status, items, total, loadedAt, hasMore, loadMore, loadingMore, moreError, retry } =
    useBoard();

  let results;
  if (status === "loading") {
    results = <InfoScreen loading text={tCommon("loading")} />;
  } else if (status === "forbidden") {
    results = <InfoScreen icon={ShieldAlert} title={t("forbiddenTitle")} text={t("forbiddenText")} />;
  } else if (status === "error") {
    results = <InfoScreen icon={WifiOff} text={tCommon("loadError")} actionText={tCommon("retry")} onAction={retry} />;
  } else if (items.length === 0) {
    results = (
      <InfoScreen
        icon={Inbox}
        title={hasFilters ? t("emptyFilteredTitle") : t("emptyTitle")}
        text={hasFilters ? t("emptyFilteredText") : t("emptyText")}
        actionText={hasFilters ? t("clearFilters") : undefined}
        onAction={clearFilters}
      />
    );
  } else {
    results = (
      <>
        <p className={styles.count} aria-live="polite">
          {t("resultCount", { count: total })}
        </p>
        <ul className={styles.grid}>
          {items.map((request) => (
            <li key={request.id}>
              <RequestCard request={request} now={loadedAt} />
            </li>
          ))}
        </ul>
        <ApiErrorMessage error={moreError} />
        {hasMore && (
          <div className={styles.loadMore}>
            <Button variant="secondary" onClick={loadMore} disabled={loadingMore} fullWidth>
              {loadingMore ? t("loadingMore") : t("loadMore")}
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.intro}>{t("intro")}</p>
      </header>
      <BoardFilters filters={filters} onChange={setFilters} />
      <section className={styles.results} aria-busy={status === "loading"}>
        {results}
      </section>
    </>
  );
}
