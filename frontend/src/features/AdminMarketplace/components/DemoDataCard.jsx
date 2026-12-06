"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Database } from "lucide-react";
import { deleteDemoData } from "@/lib/adminMarketplaceApi";
import ApiErrorMessage from "@/features/MyShop/components/ApiErrorMessage/ApiErrorMessage";
import FormMessage from "@/components/FormMessage/FormMessage";
import { useDemoData } from "../hooks/useDemoData";
import styles from "../AdminMarketplace.module.scss";

const COUNT_KEYS = ["users", "shops", "products", "images", "inquiries", "buyRequests", "enrollments", "posts"];
const CONFIRM_WORD = "DELETE";

// Demo data from scripts/seedDemoData.js (@demo-lms.in users): counts + "Delete all demo data".
// The admin must type DELETE before the delete button works.
export default function DemoDataCard({ onDeleted }) {
  const t = useTranslations("adminMarketplace.demo");
  const [reloadKey, setReloadKey] = useState(0);
  const { counts, error, isLoading } = useDemoData({ reloadKey });
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [deleted, setDeleted] = useState(null);

  const cancel = () => {
    setAsking(false);
    setTyped("");
  };

  const handleDelete = async () => {
    if (typed !== CONFIRM_WORD) return;
    setBusy(true);
    setDeleteError(null);
    try {
      const res = await deleteDemoData();
      setDeleted(res?.data?.deleted || null);
      cancel();
      setReloadKey((n) => n + 1);
      onDeleted?.();
    } catch (err) {
      setDeleteError(err);
    } finally {
      setBusy(false);
    }
  };

  const hasData = counts && counts.users > 0;

  return (
    <section className={styles.demoCard} aria-labelledby="demo-data-title" aria-busy={isLoading || busy}>
      <div className={styles.demoHead}>
        <div className={styles.statIcon}>
          <Database size={20} aria-hidden="true" />
        </div>
        <div>
          <h2 id="demo-data-title" className={styles.demoTitle}>
            {t("title")}
          </h2>
          <p className={styles.demoText}>{t("description")}</p>
        </div>
      </div>

      {deleted && <FormMessage type="success" message={t("deletedResult", deleted)} />}
      {error && <ApiErrorMessage error={error} />}

      {isLoading && <p className={styles.demoText}>{t("loading")}</p>}

      {counts && !hasData && (
        <div className={styles.demoEmpty}>
          <strong>{t("empty")}</strong>
          <p className={styles.demoText}>
            {t.rich("emptyHint", { code: (chunks) => <code className={styles.demoCode}>{chunks}</code> })}
          </p>
        </div>
      )}

      {hasData && (
        <>
          <dl className={styles.demoCounts}>
            {COUNT_KEYS.map((key) => (
              <div key={key} className={styles.demoCount}>
                <dt>{t(`counts.${key}`)}</dt>
                <dd>{counts[key]}</dd>
              </div>
            ))}
          </dl>

          {!asking ? (
            <div>
              <button
                type="button"
                className={`${styles.btn} ${styles.danger}`}
                onClick={() => {
                  setDeleted(null);
                  setAsking(true);
                }}
              >
                {t("deleteAll")}
              </button>
            </div>
          ) : (
            <form
              className={styles.demoConfirm}
              onSubmit={(e) => {
                e.preventDefault();
                handleDelete();
              }}
            >
              <p className={styles.confirmText}>{t("confirmWarning", { users: counts.users })}</p>
              <label className={styles.demoLabel} htmlFor="demo-delete-confirm">
                {t("confirmLabel", { word: CONFIRM_WORD })}
              </label>
              <div className={styles.demoConfirmRow}>
                <input
                  id="demo-delete-confirm"
                  className={`${styles.searchInput} ${styles.demoInput}`}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  disabled={busy}
                />
                <button
                  type="submit"
                  className={`${styles.btn} ${styles.danger}`}
                  disabled={busy || typed !== CONFIRM_WORD}
                >
                  {busy ? t("deleting") : t("confirmDelete")}
                </button>
                <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={cancel} disabled={busy}>
                  {t("cancel")}
                </button>
              </div>
            </form>
          )}
          {deleteError && <ApiErrorMessage error={deleteError} />}
        </>
      )}
    </section>
  );
}
