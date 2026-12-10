"use client";

import { useTranslations } from "next-intl";
import styles from "./AiSuggestionChip.module.scss";

// Wraps a form field; while `show` is true an "AI सुझाव" chip sits at the
// right end of the field's label row (the field filled from an AI draft and
// not edited yet).
export default function AiSuggestionChip({ show, children }) {
  const t = useTranslations("myShop.aiDraft");
  return (
    <div className={styles.wrap}>
      {show && <span className={styles.chip}>{t("chip")}</span>}
      {children}
    </div>
  );
}
