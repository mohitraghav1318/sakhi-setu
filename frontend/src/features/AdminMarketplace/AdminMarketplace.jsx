"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, Settings } from "lucide-react";
import { Link } from "@/i18n/navigation";
// Same guard as /admin/courses: non-admins are sent to /dashboard.
import { useAdminCourses as useAdminGate } from "@/features/AdminCourses/hooks/useAdminCourses";
import adminStyles from "@/features/AdminCourses/AdminCourses.module.scss";
import { useMarketplaceStats } from "./hooks/useMarketplaceStats";
import { TABS } from "./data/adminMarketplace.data";
import StatsCards from "./components/StatsCards";
import SellersTab from "./components/SellersTab";
import ProductsTab from "./components/ProductsTab";
import BuyRequestsTab from "./components/BuyRequestsTab";
import DemoDataCard from "./components/DemoDataCard";
import styles from "./AdminMarketplace.module.scss";

const PANELS = { sellers: SellersTab, products: ProductsTab, buyRequests: BuyRequestsTab };

export default function AdminMarketplace() {
  const t = useTranslations("adminMarketplace");
  const { user, isLoading } = useAdminGate();
  const isAdmin = user?.role === "ADMIN";
  const [tab, setTab] = useState("sellers");
  const [statsReload, setStatsReload] = useState(0);
  const [listReload, setListReload] = useState(0);
  const stats = useMarketplaceStats({ enabled: isAdmin, reloadKey: statsReload });

  if (isLoading) {
    return (
      <main className={adminStyles.page}>
        <div className={adminStyles.container}>
          <div className={adminStyles.loadingContainer} role="status">
            <div className={adminStyles.spinner} />
            <p>{t("loading")}</p>
          </div>
        </div>
      </main>
    );
  }
  if (!isAdmin) return null;

  const Panel = PANELS[tab];

  return (
    <main className={adminStyles.page}>
      <div className={adminStyles.container}>
        <header className={styles.header}>
          <div>
            <h1>{t("title")}</h1>
            <p className={styles.subtitle}>{t("subtitle")}</p>
          </div>
          <div className={styles.headerLinks}>
            <Link href="/dashboard" className={styles.headerLink}>
              <ArrowLeft size={15} aria-hidden="true" /> {t("backToDashboard")}
            </Link>
            <Link href="/admin/courses" className={styles.headerLink}>
              <Settings size={15} aria-hidden="true" /> {t("manageCourses")}
            </Link>
          </div>
        </header>

        <StatsCards {...stats} />

        <div className={styles.tabs} role="tablist" aria-label={t("title")}>
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`tab-${key}`}
              aria-selected={tab === key}
              aria-controls="admin-market-panel"
              className={`${styles.tab} ${tab === key ? styles.tabActive : ""}`}
              onClick={() => setTab(key)}
            >
              {t(`tabs.${key}`)}
            </button>
          ))}
        </div>

        <section id="admin-market-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {/* key: each tab starts with fresh filters; a demo-data delete remounts it too */}
          <Panel key={`${tab}-${listReload}`} onChanged={() => setStatsReload((n) => n + 1)} />
        </section>

        <DemoDataCard
          onDeleted={() => {
            setStatsReload((n) => n + 1);
            setListReload((n) => n + 1);
          }}
        />
      </div>
    </main>
  );
}
