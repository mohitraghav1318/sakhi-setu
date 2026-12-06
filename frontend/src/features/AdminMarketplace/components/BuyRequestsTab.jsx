"use client";

import { useLocale, useTranslations } from "next-intl";
import { CalendarClock, Mail, MapPin, Package, Phone, User } from "lucide-react";
import { listAdminBuyRequests, setBuyRequestStatus } from "@/lib/adminMarketplaceApi";
import { useAdminList } from "../hooks/useAdminList";
import { formatDate } from "../data/adminMarketplace.data";
import AdminListView from "./AdminListView";
import styles from "../AdminMarketplace.module.scss";

export default function BuyRequestsTab({ onChanged }) {
  const t = useTranslations("adminMarketplace");
  const tUnits = useTranslations("units");
  const tStates = useTranslations("states");
  const locale = useLocale();
  const list = useAdminList({ fetchPage: listAdminBuyRequests, changeStatus: setBuyRequestStatus, onChanged });

  function renderItem(request) {
    const busy = list.busyIds.includes(request.id);
    const isOpen = request.status === "OPEN";
    const stateText = tStates.has(request.state) ? tStates(request.state) : request.state;
    const unitText = tUnits.has(request.unit) ? tUnits(request.unit) : request.unit;
    return (
      <article className={`${styles.row} ${isOpen ? "" : styles.rowMuted}`} aria-busy={busy}>
        <div className={styles.rowMain}>
          <div className={styles.rowTitleLine}>
            <h3 className={styles.rowTitle}>{request.title}</h3>
            <span className={`${styles.badge} ${styles[`badge${request.status}`]}`}>{t(`status.${request.status}`)}</span>
            {isOpen && request.isExpired && <span className={`${styles.badge} ${styles.badgeWarn}`}>{t("buyRequests.expired")}</span>}
          </div>
          <p className={styles.meta}>
            <span><User size={14} aria-hidden="true" /> {request.buyer.name}</span>
            <span><Mail size={14} aria-hidden="true" /> {request.buyer.email}</span>
            {request.buyer.phone && <span><Phone size={14} aria-hidden="true" /> {request.buyer.phone}</span>}
          </p>
          <p className={styles.meta}>
            <span><Package size={14} aria-hidden="true" /> {request.quantity} {unitText}</span>
            <span><MapPin size={14} aria-hidden="true" /> {request.district}, {stateText}</span>
            <span>
              <CalendarClock size={14} aria-hidden="true" />{" "}
              {request.neededBy ? t("buyRequests.neededBy", { date: formatDate(request.neededBy, locale) }) : t("buyRequests.noDate")}
            </span>
          </p>
        </div>
        <div className={styles.actions}>
          {isOpen ? (
            <button type="button" className={`${styles.btn} ${styles.neutral}`} onClick={() => list.setStatus(request, "CLOSED")} disabled={busy}>
              {t("buyRequests.close")}
            </button>
          ) : (
            <button type="button" className={`${styles.btn} ${styles.positive}`} onClick={() => list.setStatus(request, "OPEN")} disabled={busy}>
              {t("buyRequests.reopen")}
            </button>
          )}
        </div>
      </article>
    );
  }

  return <AdminListView tab="buyRequests" list={list} renderItem={renderItem} />;
}
