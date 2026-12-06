"use client";

import { useTranslations } from "next-intl";
import { ImagePlus, Loader2, X } from "lucide-react";
import FormMessage from "@/components/FormMessage/FormMessage";
import { IMAGE_RULES } from "../../data/myShop.data";
import styles from "./ImagePicker.module.scss";

// Presentational: state lives in useImagePicker (pending) and useProductForm (existing).
export default function ImagePicker({
  existing = [],
  pending = [],
  pickErrors = [],
  onAddFiles,
  onRemovePending,
  onDeleteExisting,
  deletingImageIds = [],
  disabled = false,
}) {
  const t = useTranslations("myShop.images");
  const total = existing.length + pending.length;
  const isFull = total >= IMAGE_RULES.maxImages;

  return (
    <div className={styles.picker}>
      <div className={styles.head}>
        <span className={styles.label}>{t("label")}</span>
        <span className={styles.count}>{t("count", { count: total })}</span>
      </div>
      <p className={styles.help}>{t("help")}</p>

      <ul className={styles.grid}>
        {existing.map((img) => {
          const isDeleting = deletingImageIds.includes(img.id);
          return (
            <li key={`e-${img.id}`} className={styles.thumb}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className={styles.img} />
              <button
                type="button"
                className={styles.remove}
                onClick={() => onDeleteExisting?.(img)}
                disabled={disabled || isDeleting}
                aria-label={t("remove")}
              >
                {isDeleting ? <Loader2 size={18} className={styles.spin} /> : <X size={18} />}
              </button>
            </li>
          );
        })}

        {pending.map((p) => (
          <li key={`p-${p.id}`} className={styles.thumb}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" className={styles.img} />
            <span className={styles.newTag}>{t("new")}</span>
            <button
              type="button"
              className={styles.remove}
              onClick={() => onRemovePending(p.id)}
              disabled={disabled}
              aria-label={t("remove")}
            >
              <X size={18} />
            </button>
          </li>
        ))}

        {!isFull && (
          <li>
            <label className={`${styles.addTile} ${disabled ? styles.addTileDisabled : ""}`}>
              <ImagePlus size={30} aria-hidden="true" />
              <span>{t("add")}</span>
              <input
                type="file"
                accept={IMAGE_RULES.accept}
                multiple
                disabled={disabled}
                className={styles.fileInput}
                onChange={(e) => {
                  onAddFiles(e.target.files);
                  e.target.value = ""; // allow picking the same file again
                }}
              />
            </label>
          </li>
        )}
      </ul>

      {pickErrors.length > 0 && (
        <FormMessage
          type="error"
          message={
            <ul className={styles.errorList}>
              {pickErrors.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          }
        />
      )}
    </div>
  );
}
