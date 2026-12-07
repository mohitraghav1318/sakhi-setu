"use client";

import { useTranslations } from "next-intl";
import { BookOpen, Pencil, ShieldCheck, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Highlight from "@/features/Home/components/Highlight/Highlight";
import { ADMIN_MARKETPLACE_PATH } from "@/features/AdminMarketplace/data/adminMarketplace.data";
import hero from "../../Member/WelcomeSection/WelcomeSection.module.scss";
import styles from "./AdminWelcome.module.scss";

export default function AdminWelcome({ market, onEditProfile }) {
  const t = useTranslations("dashboard.admin");
  const s = market.stats;

  const rows = [
    { key: "inquiries", value: s?.inquiries?.new, tone: styles.marigold },
    { key: "suspended", value: s?.sellers?.suspended, tone: styles.alta },
    { key: "hidden", value: s?.products?.hidden, tone: styles.indigo },
    { key: "outOfStock", value: s?.products?.outOfStock, tone: styles.subtle },
  ];

  return (
    <section className={hero.welcome}>
      <div className={hero.panel} aria-hidden="true" />
      <div className={hero.inner}>
        <div className={hero.text}>
          <span className={styles.badge}>
            <ShieldCheck size={16} aria-hidden="true" />
            {t("badge")}
          </span>
          <Highlight as="h1" className={hero.title} before={t("title1")} highlight={t("highlight")} after={t("title2")} />
          <p className={hero.lead}>{t("lead")}</p>
          <div className={hero.actions}>
            <Link href="/admin/courses" className={hero.primary}>
              <BookOpen size={20} aria-hidden="true" />
              {t("manageCourses")}
            </Link>
            <Link href={ADMIN_MARKETPLACE_PATH} className={hero.edit}>
              <span className={styles.storeIcon} aria-hidden="true">
                <Store size={20} />
              </span>
              {t("marketplace")}
            </Link>
            <button type="button" className={hero.edit} onClick={onEditProfile}>
              <span className={hero.editIcon} aria-hidden="true">
                <Pencil size={18} />
              </span>
              {t("editProfile")}
            </button>
          </div>
        </div>

        <div className={hero.shopCol}>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>{t("attention.title")}</h2>
            {market.error && !s ? (
              <p className={styles.message}>{t("error")}</p>
            ) : (
              <ul className={styles.list}>
                {rows.map(({ key, value, tone }) => (
                  <li key={key}>
                    <Link href={ADMIN_MARKETPLACE_PATH} className={styles.row}>
                      <span className={`${styles.count} ${tone}`}>{market.isLoading ? "…" : (value ?? 0)}</span>
                      <span className={styles.rowText}>
                        <span className={styles.rowTitle}>{t(`attention.${key}.title`)}</span>
                        <span className={styles.rowDesc}>{t(`attention.${key}.desc`)}</span>
                      </span>
                      <span className={styles.arrow} aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
