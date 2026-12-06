"use client";

import { useTranslations } from "next-intl";
import { Inbox, WifiOff } from "lucide-react";
import InfoScreen from "@/features/Marketplace/components/InfoScreen/InfoScreen";
import ApiErrorMessage from "@/features/MyShop/components/ApiErrorMessage/ApiErrorMessage";
import Button from "@/components/Button/Button";
import ListToolbar from "./ListToolbar";
import styles from "../AdminMarketplace.module.scss";

// Shared frame of a tab: toolbar, loading / error / empty states, rows, Load more.
export default function AdminListView({ tab, list, renderItem }) {
  const t = useTranslations("adminMarketplace");

  let body;
  if (list.isLoading) body = <InfoScreen loading text={t("loading")} />;
  else if (list.loadError)
    body = (
      <>
        <ApiErrorMessage error={list.loadError} />
        <InfoScreen icon={WifiOff} text={t("loadError")} actionText={t("retry")} onAction={list.retry} />
      </>
    );
  else if (list.items.length === 0) body = <InfoScreen icon={Inbox} text={t(`empty.${tab}`)} />;
  else body = <ul className={styles.list}>{list.items.map((item) => <li key={item.id}>{renderItem(item)}</li>)}</ul>;

  return (
    <div className={styles.tabPanel}>
      <ListToolbar tab={tab} filters={list.filters} setFilter={list.setFilter} total={list.total} isLoading={list.isLoading} />
      <ApiErrorMessage error={list.actionError} />
      {body}
      <ApiErrorMessage error={list.moreError} />
      {list.hasMore && (
        <div className={styles.loadMore}>
          <Button variant="secondary" onClick={list.loadMore} isLoading={list.loadingMore}>
            {t("loadMore")}
          </Button>
        </div>
      )}
    </div>
  );
}
