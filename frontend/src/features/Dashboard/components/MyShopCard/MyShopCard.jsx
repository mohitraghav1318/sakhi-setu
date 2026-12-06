"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, MessageSquare, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useMyShopCard } from "./hooks/useMyShopCard";
import styles from "./MyShopCard.module.scss";

// Dashboard entry point to /my-shop (SHG_MEMBER only; the parent decides).
export default function MyShopCard() {
  const t = useTranslations("myShop.dashboardCard");
  const tMarket = useTranslations("marketplace.dashboardCard");
  const { profile, isLoading } = useMyShopCard();

  let text = t("start");
  let cta = t("startCta");
  if (profile) {
    text =
      profile.status === "SUSPENDED"
        ? t("suspended")
        : t("products", { count: profile.productCounts?.total ?? 0 });
    cta = t("open");
  }

  return (
    <Link href="/my-shop" className={styles.card}>
      <span className={styles.icon} aria-hidden="true">
        <Store size={26} />
      </span>
      <span className={styles.meta}>
        <span className={styles.label}>{t("title")}</span>
        <strong className={styles.name}>{isLoading ? "..." : profile?.shopName || text}</strong>
        {!isLoading && profile && <span className={styles.sub}>{text}</span>}
        {!isLoading && profile?.newInquiryCount > 0 && (
          <span className={styles.messages}>
            <MessageSquare size={14} aria-hidden="true" />
            {tMarket("newMessages", { count: profile.newInquiryCount })}
          </span>
        )}
      </span>
      <span className={styles.cta}>
        {cta}
        <ArrowRight size={16} aria-hidden="true" />
      </span>
    </Link>
  );
}
