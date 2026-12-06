"use client";

import { useTranslations } from "next-intl";
import { Check, Copy, Inbox as InboxIcon } from "lucide-react";
import FormMessage from "@/components/FormMessage/FormMessage";
import InquiryCard from "../InquiryCard/InquiryCard";
import StatusScreen from "../StatusScreen/StatusScreen";
import ApiErrorMessage from "../ApiErrorMessage/ApiErrorMessage";
import { INQUIRY_FILTERS } from "../../data/myShop.data";
import { useInbox } from "./hooks/useInbox";
import styles from "./Inbox.module.scss";

// "Messages" tab of the shop manager: buyer inquiries with status filters and actions.
export default function Inbox({ profile, onCountAdjust, onCountRefresh }) {
  const t = useTranslations("marketplace.inbox");
  const {
    locale,
    filter,
    setFilter,
    status,
    items,
    loadedAt,
    retry,
    busyIds,
    actionError,
    changeStatus,
    copyState,
    copyShopLink,
    shopUrl,
  } = useInbox({ sellerId: profile.id, onCountAdjust, onCountRefresh });

  let body;
  if (status === "loading") body = <StatusScreen status="loading" />;
  else if (status === "error") body = <StatusScreen status="error" errorText={t("loadError")} onRetry={retry} />;
  else if (items.length === 0 && filter) body = <p className={styles.emptyFiltered}>{t("emptyFiltered")}</p>;
  else if (items.length === 0) {
    body = (
      <div className={styles.empty}>
        <div className={styles.emptyIcon} aria-hidden="true">
          <InboxIcon size={40} />
        </div>
        <h3 className={styles.emptyTitle}>{t("emptyTitle")}</h3>
        <p className={styles.emptyText}>{t("emptyText")}</p>
        <button type="button" className={styles.copyBtn} onClick={copyShopLink}>
          {copyState === "copied" ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
          {copyState === "copied" ? t("copied") : t("copyLink")}
        </button>
        {copyState === "failed" && <FormMessage type="error" message={t("copyFailed", { url: shopUrl() })} />}
      </div>
    );
  } else {
    body = (
      <ul className={styles.list}>
        {items.map((inquiry) => (
          <li key={inquiry.id}>
            <InquiryCard
              inquiry={inquiry}
              shopName={profile.shopName}
              now={loadedAt}
              locale={locale}
              isBusy={busyIds.includes(inquiry.id)}
              onChangeStatus={changeStatus}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={styles.inbox}>
      <div className={styles.filters} role="group" aria-label={t("tabMessages")}>
        {INQUIRY_FILTERS.map((value) => (
          <button
            key={value || "all"}
            type="button"
            className={`${styles.chip} ${filter === value ? styles.chipActive : ""}`}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value ? t(`filter${value}`) : t("filterAll")}
          </button>
        ))}
      </div>
      <ApiErrorMessage error={actionError} />
      {body}
    </div>
  );
}
