"use client";

import { useTranslations } from "next-intl";
import { ClipboardList, MessageSquare, Package, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Highlight from "@/features/Home/components/Highlight/Highlight";
import { ADMIN_MARKETPLACE_PATH } from "@/features/AdminMarketplace/data/adminMarketplace.data";
import section from "../overview.module.scss";
import styles from "./MarketOverview.module.scss";

export default function MarketOverview({ stats: s, isLoading, error }) {
  const t = useTranslations("dashboard.admin.market");

  const cards = [
    { key: "sellers", icon: Store, tone: section.leaf, value: s?.sellers?.active, sub: t("sellers.sub", { count: s?.sellers?.suspended ?? 0 }) },
    {
      key: "products",
      icon: Package,
      tone: section.indigo,
      value: s?.products?.active,
      sub: t("products.sub", { hidden: s?.products?.hidden ?? 0, outOfStock: s?.products?.outOfStock ?? 0 }),
    },
    { key: "requests", icon: ClipboardList, tone: section.marigold, value: s?.buyRequests?.open, sub: t("requests.sub", { count: s?.buyers ?? 0 }) },
    { key: "inquiries", icon: MessageSquare, tone: section.alta, value: s?.inquiries?.total, sub: t("inquiries.sub", { count: s?.inquiries?.last7Days ?? 0 }) },
  ];

  return (
    <section className={section.section} aria-labelledby="admin-market-title">
      <div className={section.head}>
        <div className={section.headText}>
          <Highlight
            id="admin-market-title"
            className={section.title}
            before={t("title1")}
            highlight={t("highlight")}
            after={t("title2")}
          />
          <p className={section.lead}>{t("lead")}</p>
        </div>
        <Link href={ADMIN_MARKETPLACE_PATH} className={section.allLink}>
          {t("open")} →
        </Link>
      </div>

      {error && !s ? (
        <p className={section.message} role="alert">{t("error")}</p>
      ) : (
        <ul className={styles.grid}>
          {cards.map(({ key, icon: Icon, tone, value, sub }) => (
            <li key={key}>
              <Link href={ADMIN_MARKETPLACE_PATH} className={styles.card}>
                <span className={styles.top}>
                  <span className={styles.label}>{t(`${key}.label`)}</span>
                  <span className={`${styles.icon} ${tone}`} aria-hidden="true">
                    <Icon size={20} />
                  </span>
                </span>
                <span className={styles.value}>{isLoading ? "…" : (value ?? 0)}</span>
                <span className={styles.sub}>{isLoading ? " " : sub}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
