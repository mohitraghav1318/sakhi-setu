"use client";

import { useLocale, useTranslations } from "next-intl";
import { Mail, MapPin, Package, Phone, User } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { listAdminSellers, setSellerStatus } from "@/lib/adminMarketplaceApi";
import { shopPath } from "@/features/Marketplace/data/marketplace.data";
import { useAdminList } from "../hooks/useAdminList";
import { formatDate } from "../data/adminMarketplace.data";
import AdminListView from "./AdminListView";
import ConfirmAction from "./ConfirmAction";
import styles from "../AdminMarketplace.module.scss";

export default function SellersTab({ onChanged }) {
  const t = useTranslations("adminMarketplace");
  const tStates = useTranslations("states");
  const locale = useLocale();
  const list = useAdminList({ fetchPage: listAdminSellers, changeStatus: setSellerStatus, onChanged });

  function renderItem(seller) {
    const busy = list.busyIds.includes(seller.id);
    const isActive = seller.status === "ACTIVE";
    const stateText = tStates.has(seller.state) ? tStates(seller.state) : seller.state;
    return (
      <article className={`${styles.row} ${isActive ? "" : styles.rowMuted}`} aria-busy={busy}>
        <div className={styles.rowMain}>
          <div className={styles.rowTitleLine}>
            <h3 className={styles.rowTitle}>{seller.shopName}</h3>
            <span className={`${styles.badge} ${styles[`badge${seller.status}`]}`}>{t(`status.${seller.status}`)}</span>
          </div>
          <p className={styles.meta}>
            <span><User size={14} aria-hidden="true" /> {seller.owner.name}</span>
            <span><Mail size={14} aria-hidden="true" /> {seller.owner.email}</span>
            <span><Phone size={14} aria-hidden="true" /> {seller.owner.phone || seller.whatsappNumber}</span>
          </p>
          <p className={styles.meta}>
            <span><MapPin size={14} aria-hidden="true" /> {seller.district}, {stateText}</span>
            <span><Package size={14} aria-hidden="true" /> {t("sellers.productCount", { count: seller.productCount })}</span>
            <span>{t("since", { date: formatDate(seller.createdAt, locale) })}</span>
          </p>
        </div>
        <div className={styles.actions}>
          {isActive && (
            <Link href={shopPath(seller.id)} className={`${styles.btn} ${styles.ghost}`} target="_blank">
              {t("view")}
            </Link>
          )}
          {isActive ? (
            <ConfirmAction
              label={t("sellers.suspend")}
              question={t("sellers.suspendConfirm")}
              onConfirm={() => list.setStatus(seller, "SUSPENDED")}
              disabled={busy}
            />
          ) : (
            <button type="button" className={`${styles.btn} ${styles.positive}`} onClick={() => list.setStatus(seller, "ACTIVE")} disabled={busy}>
              {t("sellers.activate")}
            </button>
          )}
        </div>
      </article>
    );
  }

  return <AdminListView tab="sellers" list={list} renderItem={renderItem} />;
}
