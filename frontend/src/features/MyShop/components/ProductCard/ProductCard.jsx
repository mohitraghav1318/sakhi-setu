"use client";

import { useTranslations } from "next-intl";
import { Eye, EyeOff, ImageOff, PackageCheck, PackageX, Pencil, Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { editProductPath } from "../../data/myShop.data";
import { useProductCard } from "./hooks/useProductCard";
import styles from "./ProductCard.module.scss";

export default function ProductCard({ product, disabled, isBusy, onToggleStatus, onToggleStock, onDelete }) {
  const t = useTranslations("myShop.card");
  const tUnits = useTranslations("units");
  const tOccupations = useTranslations("occupations");
  const { isConfirming, askDelete, cancelDelete, confirmDelete } = useProductCard(product, onDelete);

  const image = product.images?.[0];
  const isHidden = product.status === "HIDDEN";
  const locked = disabled || isBusy;

  return (
    <article className={`${styles.card} ${isHidden ? styles.cardHidden : ""}`} aria-busy={isBusy}>
      <div className={styles.media}>
        {image ? (
          // Cloudinary URLs are already resized server-side; next/image would need remotePatterns.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.url} alt={product.title} className={styles.image} loading="lazy" />
        ) : (
          <div className={styles.placeholder}>
            <ImageOff size={36} aria-hidden="true" />
            <span>{t("noPhoto")}</span>
          </div>
        )}
        <div className={styles.badges}>
          {isHidden && <span className={`${styles.badge} ${styles.badgeHidden}`}>{t("hidden")}</span>}
          {!product.isAvailable && <span className={`${styles.badge} ${styles.badgeStock}`}>{t("outOfStock")}</span>}
        </div>
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>{product.title}</h3>
        <p className={styles.price}>
          {tUnits(`per.${product.unit}`, { price: product.price.toLocaleString("en-IN") })}
        </p>
        <span className={styles.chip}>{tOccupations(product.category)}</span>
      </div>

      {isConfirming ? (
        <div className={styles.confirm} role="group" aria-label={t("confirmDelete")}>
          <p className={styles.confirmText}>{t("confirmDelete")}</p>
          <div className={styles.confirmActions}>
            <button type="button" className={`${styles.action} ${styles.danger}`} onClick={confirmDelete}>
              <Trash2 size={18} aria-hidden="true" />
              {t("confirmYes")}
            </button>
            <button type="button" className={styles.action} onClick={cancelDelete}>
              {t("confirmNo")}
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          {disabled ? (
            <span className={`${styles.action} ${styles.actionDisabled}`} aria-disabled="true">
              <Pencil size={18} aria-hidden="true" />
              {t("edit")}
            </span>
          ) : (
            <Link href={editProductPath(product.id)} className={`${styles.action} ${styles.primary}`}>
              <Pencil size={18} aria-hidden="true" />
              {t("edit")}
            </Link>
          )}
          <button type="button" className={styles.action} onClick={() => onToggleStatus(product)} disabled={locked}>
            {isHidden ? <Eye size={18} aria-hidden="true" /> : <EyeOff size={18} aria-hidden="true" />}
            {isHidden ? t("show") : t("hide")}
          </button>
          <button type="button" className={styles.action} onClick={() => onToggleStock(product)} disabled={locked}>
            {product.isAvailable ? (
              <PackageX size={18} aria-hidden="true" />
            ) : (
              <PackageCheck size={18} aria-hidden="true" />
            )}
            {product.isAvailable ? t("markOut") : t("markIn")}
          </button>
          <button type="button" className={`${styles.action} ${styles.danger}`} onClick={askDelete} disabled={locked}>
            <Trash2 size={18} aria-hidden="true" />
            {isBusy ? t("working") : t("delete")}
          </button>
        </div>
      )}
    </article>
  );
}
