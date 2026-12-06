"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, MapPin, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { shopPath } from "@/features/Marketplace/data/marketplace.data";
import styles from "./SellerCard.module.scss";

export default function SellerCard({ seller }) {
  const t = useTranslations("marketplace.detail");
  const tStates = useTranslations("states");
  const stateText = tStates.has(seller.state) ? tStates(seller.state) : seller.state;

  return (
    <section className={styles.card} aria-labelledby="seller-title">
      <span className={styles.label}>{t("seller")}</span>
      <div className={styles.row}>
        <span className={styles.icon} aria-hidden="true">
          <Store size={24} />
        </span>
        <div className={styles.info}>
          <h2 id="seller-title" className={styles.name}>
            {seller.shopName}
          </h2>
          <p className={styles.location}>
            <MapPin size={14} aria-hidden="true" />
            {seller.district}, {stateText}
          </p>
        </div>
      </div>
      {seller.bio && <p className={styles.bio}>{seller.bio}</p>}
      <Link href={shopPath(seller.id)} className={styles.link}>
        {t("viewShop")}
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}
