"use client";

import { useTranslations } from "next-intl";
import { Loader2, Store, WifiOff } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Button from "@/components/Button/Button";
import styles from "./StatusScreen.module.scss";

// The non-"ready" states of a /my-shop page: loading, not an SHG member, load error.
export default function StatusScreen({ status, onRetry, errorText }) {
  const t = useTranslations("myShop");

  if (status === "loading") {
    return (
      <div className={styles.box} role="status">
        <Loader2 size={36} className={styles.spin} aria-hidden="true" />
        <p className={styles.text}>{t("loading")}</p>
      </div>
    );
  }

  if (status === "notMember") {
    return (
      <div className={styles.box}>
        <div className={styles.icon}>
          <Store size={32} aria-hidden="true" />
        </div>
        <h1 className={styles.title}>{t("notMember.title")}</h1>
        <p className={styles.text}>{t("notMember.text")}</p>
        <Link href="/dashboard" className={styles.link}>
          {t("notMember.link")}
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.box} role="alert">
      <div className={styles.icon}>
        <WifiOff size={32} aria-hidden="true" />
      </div>
      <p className={styles.text}>{errorText || t("loadError")}</p>
      {onRetry && <Button onClick={onRetry}>{t("retry")}</Button>}
    </div>
  );
}
