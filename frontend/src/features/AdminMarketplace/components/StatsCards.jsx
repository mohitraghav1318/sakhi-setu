"use client";

import { useTranslations } from "next-intl";
import { ClipboardList, MessageSquare, Package, Store, Users } from "lucide-react";
import ApiErrorMessage from "@/features/MyShop/components/ApiErrorMessage/ApiErrorMessage";
import styles from "../AdminMarketplace.module.scss";

// The 5 stat cards from GET /api/admin/marketplace/stats.
export default function StatsCards({ stats, error, isLoading }) {
  const t = useTranslations("adminMarketplace.stats");

  if (isLoading) {
    return (
      <div className={styles.statsGrid} aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`${styles.statCard} ${styles.statSkeleton}`} />
        ))}
      </div>
    );
  }
  if (!stats) return error ? <ApiErrorMessage error={error} /> : null;

  const cards = [
    { icon: Store, label: t("sellers"), value: stats.sellers.active, sub: t("sellersSub", stats.sellers) },
    { icon: Package, label: t("products"), value: stats.products.active, sub: t("productsSub", stats.products) },
    { icon: MessageSquare, label: t("inquiries"), value: stats.inquiries.total, sub: t("inquiriesSub", stats.inquiries) },
    { icon: ClipboardList, label: t("buyRequests"), value: stats.buyRequests.open, sub: t("buyRequestsSub", stats.buyRequests) },
    { icon: Users, label: t("buyers"), value: stats.buyers, sub: t("buyersSub") },
  ];

  return (
    <div className={styles.statsGrid}>
      {cards.map(({ icon: Icon, label, value, sub }) => (
        <div key={label} className={styles.statCard}>
          <div className={styles.statIcon}>
            <Icon size={20} aria-hidden="true" />
          </div>
          <div className={styles.statMeta}>
            <span className={styles.statLabel}>{label}</span>
            <strong className={styles.statValue}>{value}</strong>
            <span className={styles.statSub}>{sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
