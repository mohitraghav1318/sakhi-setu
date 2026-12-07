"use client";

import { useTranslations } from "next-intl";
import { Plus, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cldUrl } from "@/lib/cloudinaryImage";
import { MY_SHOP_PATH, NEW_PRODUCT_PATH } from "@/features/MyShop/data/myShop.data";
import styles from "./ShopCard.module.scss";

// The "My shop" card on the indigo panel. profile = null means no shop yet.
export default function ShopCard({ profile, photoUrl, isLoading }) {
  const t = useTranslations("dashboard.member.shop");

  if (isLoading) {
    return <div className={`${styles.card} ${styles.skeleton}`} aria-hidden="true" />;
  }

  const isSuspended = profile?.status === "SUSPENDED";

  return (
    <div className={styles.card}>
      <div className={styles.media}>
        {profile && photoUrl ? (
          // Cloudinary product photo, resized via cldUrl.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cldUrl(photoUrl, 720)} alt="" className={styles.photo} loading="lazy" decoding="async" />
        ) : (
          <span className={styles.photoEmpty} aria-hidden="true">
            <Store size={40} />
          </span>
        )}
        {profile && (
          <span className={`${styles.status} ${isSuspended ? styles.statusOff : styles.statusOn}`}>
            <span className={styles.dot} aria-hidden="true" />
            {isSuspended ? t("suspended") : t("live")}
          </span>
        )}
      </div>

      <div className={styles.body}>
        {profile ? (
          <>
            <div>
              <span className={styles.label}>{t("label")}</span>
              <strong className={styles.name}>{profile.shopName}</strong>
            </div>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.statValue}>{profile.productCounts?.total ?? 0}</span>
                <span className={styles.statLabel}>{t("products")}</span>
              </div>
              <div className={`${styles.stat} ${styles.statWarm}`}>
                <span className={`${styles.statValue} ${styles.statValueAlta}`}>{profile.newInquiryCount ?? 0}</span>
                <span className={`${styles.statLabel} ${styles.statLabelWarm}`}>{t("messages")}</span>
              </div>
            </div>
            <div className={styles.buttons}>
              <Link href={MY_SHOP_PATH} className={styles.open}>
                {t("open")}
              </Link>
              <Link href={NEW_PRODUCT_PATH} className={styles.add}>
                <Plus size={18} aria-hidden="true" />
                {t("add")}
              </Link>
            </div>
          </>
        ) : (
          <>
            <div>
              <span className={styles.label}>{t("label")}</span>
              <strong className={styles.name}>{t("startTitle")}</strong>
            </div>
            <p className={styles.note}>{t("startText")}</p>
            <Link href={MY_SHOP_PATH} className={`${styles.open} ${styles.full}`}>
              {t("startCta")}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
