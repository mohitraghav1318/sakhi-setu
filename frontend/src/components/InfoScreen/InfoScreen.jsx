"use client";

import { Loader2 } from "lucide-react";
import Button from "@/components/Button/Button";
import { Link } from "@/i18n/navigation";
import styles from "./InfoScreen.module.scss";

// Centered message box for loading / empty / error / not-found states.
// Optional actions: `onAction` (a button) or `href` (a link), with `actionText`.
export default function InfoScreen({ icon: Icon, title, text, actionText, onAction, href, loading = false }) {
  return (
    <div className={styles.box} role={loading ? "status" : undefined}>
      <div className={styles.icon} aria-hidden="true">
        {loading ? <Loader2 size={32} className={styles.spin} /> : Icon && <Icon size={32} />}
      </div>
      {title && <h2 className={styles.title}>{title}</h2>}
      {text && <p className={styles.text}>{text}</p>}
      {actionText && href && (
        <Link href={href} className={styles.link}>
          {actionText}
        </Link>
      )}
      {actionText && onAction && <Button onClick={onAction}>{actionText}</Button>}
    </div>
  );
}
