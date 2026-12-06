"use client";

import { useTranslations } from "next-intl";
import { Clock, ImageOff, MessageCircle, Phone, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cldUrl } from "@/lib/cloudinaryImage";
import { IMG_WIDTH, productPath, telUrl, whatsappUrl } from "@/features/Marketplace/data/marketplace.data";
import { INQUIRY_ACTION, relativeTime } from "../../data/myShop.data";
import styles from "./InquiryCard.module.scss";

// One buyer message in the seller inbox.
export default function InquiryCard({ inquiry, shopName, now, locale, isBusy, onChangeStatus }) {
  const t = useTranslations("marketplace.inbox");
  const action = INQUIRY_ACTION[inquiry.status];
  const { product } = inquiry;
  const waText = t("waReply", { name: inquiry.buyerName, shop: shopName });

  return (
    <article className={`${styles.card} ${styles[`status${inquiry.status}`]}`} aria-busy={isBusy}>
      <header className={styles.head}>
        <div className={styles.who}>
          <strong className={styles.name}>{inquiry.buyerName}</strong>
          <span className={styles.phone}>+91 {inquiry.buyerPhone}</span>
        </div>
        <span className={`${styles.badge} ${styles[`badge${inquiry.status}`]}`}>{t(`status${inquiry.status}`)}</span>
      </header>

      <p className={styles.time}>
        <Clock size={14} aria-hidden="true" />
        <time dateTime={inquiry.createdAt} title={new Date(inquiry.createdAt).toLocaleString(locale)}>
          {relativeTime(inquiry.createdAt, now, locale)}
        </time>
      </p>

      {product ? (
        <Link href={productPath(product.id)} className={styles.product}>
          {product.firstImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cldUrl(product.firstImageUrl, IMG_WIDTH.thumb)}
              alt=""
              width={48}
              height={48}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <span className={styles.noImg} aria-hidden="true">
              <ImageOff size={20} />
            </span>
          )}
          <span>
            <span className={styles.productLabel}>{t("aboutProduct")}</span> {product.title}
          </span>
        </Link>
      ) : (
        <p className={styles.product}>
          <span className={styles.noImg} aria-hidden="true">
            <Store size={20} />
          </span>
          <span>{t("shopMessage")}</span>
        </p>
      )}

      <p className={styles.message}>{inquiry.message}</p>

      <div className={styles.contact}>
        <a href={telUrl(inquiry.buyerPhone)} className={`${styles.btn} ${styles.call}`}>
          <Phone size={18} aria-hidden="true" />
          {t("call")}
        </a>
        <a
          href={whatsappUrl(inquiry.buyerPhone, waText)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.btn} ${styles.whatsapp}`}
        >
          <MessageCircle size={18} aria-hidden="true" />
          {t("whatsapp")}
        </a>
      </div>

      {action && (
        <button
          type="button"
          className={`${styles.btn} ${styles.action}`}
          onClick={() => onChangeStatus(inquiry, action.next)}
          disabled={isBusy}
        >
          {isBusy ? t("working") : t(action.labelKey)}
        </button>
      )}
    </article>
  );
}
