"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, Sprout } from "lucide-react";
import { Link } from "@/i18n/navigation";
import styles from "./SkillMarket.module.scss";

// Shown only to an enrolled SHG member (the caller decides).
export default function StartSellingCta() {
  const t = useTranslations("courses.skillMarket");

  return (
    <section className={styles.cta}>
      <div className={styles.ctaIcon} aria-hidden="true">
        <Sprout size={24} />
      </div>
      <div className={styles.ctaText}>
        <h2 className={styles.ctaTitle}>{t("ctaTitle")}</h2>
        <p className={styles.ctaBody}>{t("ctaBody")}</p>
      </div>
      <Link href="/my-shop" className={styles.ctaBtn}>
        {t("ctaButton")} <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}
