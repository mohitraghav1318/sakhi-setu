"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import styles from "../AdminMarketplace.module.scss";

// A button that asks "Are you sure?" inline before calling onConfirm.
export default function ConfirmAction({ label, question, onConfirm, disabled, variant = "danger" }) {
  const t = useTranslations("adminMarketplace.confirm");
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" className={`${styles.btn} ${styles[variant]}`} onClick={() => setAsking(true)} disabled={disabled}>
        {label}
      </button>
    );
  }

  return (
    <span className={styles.confirm} role="group" aria-label={question}>
      <span className={styles.confirmText}>{question}</span>
      <button
        type="button"
        className={`${styles.btn} ${styles.danger}`}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        disabled={disabled}
      >
        {t("yes")}
      </button>
      <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={() => setAsking(false)}>
        {t("no")}
      </button>
    </span>
  );
}
