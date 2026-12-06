"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { CalendarDays, ClipboardList, MapPin, Plus, WifiOff } from "lucide-react";
import { Link } from "@/i18n/navigation";
import FormMessage from "@/components/FormMessage/FormMessage";
import ApiErrorMessage from "@/features/MyShop/components/ApiErrorMessage/ApiErrorMessage";
import InfoScreen from "@/features/Marketplace/components/InfoScreen/InfoScreen";
import { NEW_PATH, formatDate, formatNeededBy, isExpired, isOpenCapError } from "../../data/buyRequests.data";
import { useMyRequests } from "./hooks/useMyRequests";
import styles from "./MyRequests.module.scss";

// /buy-requests/mine — the buyer's own requests with Close / Reopen.
export default function MyRequests() {
  const t = useTranslations("buyRequests.mine");
  const tCommon = useTranslations("buyRequests");
  const tUnits = useTranslations("units");
  const tStates = useTranslations("states");
  const tOccupations = useTranslations("occupations");
  const locale = useLocale();
  const searchParams = useSearchParams();
  const justPosted = searchParams.get("posted") === "1";
  const { status, items, loadedAt, retry, busyIds, actionError, toggleStatus } = useMyRequests();

  const newButton = (
    <Link href={NEW_PATH} className={styles.newBtn}>
      <Plus size={22} aria-hidden="true" />
      {t("newRequest")}
    </Link>
  );

  let body;
  if (status === "loading") {
    body = <InfoScreen loading text={tCommon("loading")} />;
  } else if (status === "error") {
    body = <InfoScreen icon={WifiOff} text={tCommon("loadError")} actionText={tCommon("retry")} onAction={retry} />;
  } else if (items.length === 0) {
    body = (
      <InfoScreen
        icon={ClipboardList}
        title={t("emptyTitle")}
        text={t("emptyText")}
        actionText={t("emptyCta")}
        href={NEW_PATH}
      />
    );
  } else {
    body = (
      <ul className={styles.list}>
        {items.map((request) => {
          const expired = isExpired(request, loadedAt);
          const busy = busyIds.includes(request.id);
          const stateText = tStates.has(request.state) ? tStates(request.state) : request.state;
          return (
            <li
              key={request.id}
              className={`${styles.card} ${request.status === "OPEN" && !expired ? styles.cardOpen : styles.cardMuted}`}
              data-testid="my-request"
            >
              <div className={styles.head}>
                <h2 className={styles.title}>{request.title}</h2>
                <span className={`${styles.badge} ${styles[`badge${request.status}`]}`}>
                  {t(`status${request.status}`)}
                </span>
              </div>
              {expired && (
                <p className={styles.expired} role="note">
                  <strong>{t("expired")}</strong> {t("expiredText")}
                </p>
              )}
              <p className={styles.qty}>
                {tCommon("quantity", { qty: request.quantity, unit: tUnits(request.unit) })}
                <span className={styles.category}>{tOccupations(request.category)}</span>
              </p>
              <p className={styles.meta}>
                <MapPin size={16} aria-hidden="true" />
                {request.district}, {stateText}
              </p>
              <p className={styles.meta}>
                <CalendarDays size={16} aria-hidden="true" />
                {request.neededBy
                  ? tCommon("neededBy", { date: formatNeededBy(request.neededBy, locale) })
                  : tCommon("noDeadline")}
              </p>
              <p className={styles.posted}>{t("postedOn", { date: formatDate(request.createdAt, locale) })}</p>
              <button
                type="button"
                className={`${styles.action} ${request.status === "OPEN" ? styles.actionClose : styles.actionReopen}`}
                onClick={() => toggleStatus(request)}
                disabled={busy}
              >
                {busy ? t("working") : request.status === "OPEN" ? t("close") : t("reopen")}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.pageTitle}>{t("title")}</h1>
        <p className={styles.intro}>{t("intro")}</p>
      </header>
      {justPosted && <FormMessage type="success" message={t("posted")} />}
      {status === "ready" && items.length > 0 && newButton}
      <ApiErrorMessage error={isOpenCapError(actionError) ? t("openCap") : actionError} />
      {body}
    </>
  );
}
