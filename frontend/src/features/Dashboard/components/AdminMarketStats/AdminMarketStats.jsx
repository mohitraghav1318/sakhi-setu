"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, ClipboardList, MessageSquare, Package, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useMarketplaceStats } from "@/features/AdminMarketplace/hooks/useMarketplaceStats";
import { ADMIN_MARKETPLACE_PATH } from "@/features/AdminMarketplace/data/adminMarketplace.data";
import dashStyles from "../../Dashboard.module.scss";
import styles from "./AdminMarketStats.module.scss";

// Admin dashboard: a small Marketplace stats row linking to /admin/marketplace.
// Rendered for ADMIN only, so the ADMIN-only stats endpoint is never hit by others.
export default function AdminMarketStats() {
  const t = useTranslations("adminMarketplace.stats");
  const { stats, isLoading, error } = useMarketplaceStats();

  const cards = stats
    ? [
        { icon: Store, label: t("sellers"), value: stats.sellers.active },
        { icon: Package, label: t("products"), value: stats.products.active },
        { icon: ClipboardList, label: t("buyRequests"), value: stats.buyRequests.open },
        { icon: MessageSquare, label: t("newInquiries"), value: stats.inquiries.new },
      ]
    : [];

  return (
    <section className={dashStyles.adminSection} aria-labelledby="admin-market-title">
      <div className={styles.head}>
        <div className={dashStyles.adminSectionHeader}>
          <Store size={20} className={dashStyles.adminSectionIcon} aria-hidden="true" />
          <h2 id="admin-market-title" className={dashStyles.adminSectionTitle}>
            {t("title")}
          </h2>
        </div>
        <Link href={ADMIN_MARKETPLACE_PATH} className={styles.link}>
          {t("open")} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      {isLoading ? (
        <div className={styles.grid}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${dashStyles.adminStatCard} ${dashStyles.adminStatSkeleton}`} />
          ))}
        </div>
      ) : error && !stats ? (
        <p className={dashStyles.adminStatsError}>{error.message}</p>
      ) : (
        <div className={styles.grid}>
          {cards.map(({ icon: Icon, label, value }) => (
            <Link key={label} href={ADMIN_MARKETPLACE_PATH} className={`${dashStyles.adminStatCard} ${styles.card}`}>
              <div className={`${dashStyles.adminStatIcon} ${dashStyles.adminStatIconCourse}`}>
                <Icon size={22} aria-hidden="true" />
              </div>
              <div className={dashStyles.adminStatMeta}>
                <span className={dashStyles.adminStatLabel}>{label}</span>
                <strong className={dashStyles.adminStatValue}>{value}</strong>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
