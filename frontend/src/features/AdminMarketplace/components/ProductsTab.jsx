"use client";

import { useTranslations } from "next-intl";
import { ImageOff, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cldUrl } from "@/lib/cloudinaryImage";
import { listAdminProducts, setProductStatus } from "@/lib/adminMarketplaceApi";
import { productPath } from "@/features/Marketplace/data/marketplace.data";
import { useAdminList } from "../hooks/useAdminList";
import AdminListView from "./AdminListView";
import ConfirmAction from "./ConfirmAction";
import styles from "../AdminMarketplace.module.scss";

const THUMB_WIDTH = 160;

export default function ProductsTab({ onChanged }) {
  const t = useTranslations("adminMarketplace");
  const tUnits = useTranslations("units");
  const tOcc = useTranslations("occupations");
  const list = useAdminList({ fetchPage: listAdminProducts, changeStatus: setProductStatus, onChanged });

  function renderItem(product) {
    const busy = list.busyIds.includes(product.id);
    const isActive = product.status === "ACTIVE";
    // The public page only works while both the product and its seller are ACTIVE.
    const isPublic = isActive && product.seller.status === "ACTIVE";
    return (
      <article className={`${styles.row} ${isActive ? "" : styles.rowMuted}`} aria-busy={busy}>
        <div className={styles.thumb}>
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cldUrl(product.image.url, THUMB_WIDTH)} alt="" width={80} height={80} loading="lazy" />
          ) : (
            <ImageOff size={24} aria-hidden="true" />
          )}
        </div>
        <div className={styles.rowMain}>
          <div className={styles.rowTitleLine}>
            <h3 className={styles.rowTitle}>{product.title}</h3>
            <span className={`${styles.badge} ${styles[`badge${product.status}`]}`}>{t(`status.${product.status}`)}</span>
            {!product.isAvailable && <span className={`${styles.badge} ${styles.badgeWarn}`}>{t("products.outOfStock")}</span>}
          </div>
          <p className={styles.meta}>
            <span><Store size={14} aria-hidden="true" /> {product.seller.shopName}</span>
            {product.seller.status === "SUSPENDED" && (
              <span className={`${styles.badge} ${styles.badgeSUSPENDED}`}>{t("products.sellerSuspended")}</span>
            )}
          </p>
          <p className={styles.meta}>
            <strong>{tUnits(`per.${product.unit}`, { price: product.price.toLocaleString("en-IN") })}</strong>
            <span>{tOcc.has(product.category) ? tOcc(product.category) : product.category}</span>
          </p>
        </div>
        <div className={styles.actions}>
          {isPublic && (
            <Link href={productPath(product.id)} className={`${styles.btn} ${styles.ghost}`} target="_blank">
              {t("view")}
            </Link>
          )}
          {isActive ? (
            <button type="button" className={`${styles.btn} ${styles.neutral}`} onClick={() => list.setStatus(product, "HIDDEN")} disabled={busy}>
              {t("products.hide")}
            </button>
          ) : (
            <button type="button" className={`${styles.btn} ${styles.positive}`} onClick={() => list.setStatus(product, "ACTIVE")} disabled={busy}>
              {t("products.show")}
            </button>
          )}
          <ConfirmAction
            label={t("products.remove")}
            question={t("products.removeConfirm")}
            onConfirm={() => list.setStatus(product, "REMOVED")}
            disabled={busy}
          />
        </div>
      </article>
    );
  }

  return <AdminListView tab="products" list={list} renderItem={renderItem} />;
}
