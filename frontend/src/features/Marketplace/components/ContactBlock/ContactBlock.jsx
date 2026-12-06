"use client";

import { useLocale, useTranslations } from "next-intl";
import { MessageCircle, Phone } from "lucide-react";
import InquiryForm from "./InquiryForm";
import { absoluteUrl, productPath, shopPath, telUrl, whatsappUrl } from "../../data/marketplace.data";
import styles from "./ContactBlock.module.scss";

// WhatsApp + Call (only when the seller shares a number) and the inquiry form (always).
// With `product` everything is about that product; without it, about the shop.
export default function ContactBlock({ seller, product }) {
  const t = useTranslations("marketplace.contact");
  const locale = useLocale();
  const number = seller.whatsappNumber;

  let waText = "";
  if (number) {
    waText = product
      ? t("waProduct", { title: product.title, url: absoluteUrl(locale, productPath(product.id)) })
      : t("waShop", { shop: seller.shopName, url: absoluteUrl(locale, shopPath(seller.id)) });
  }

  return (
    <section className={styles.block} aria-labelledby="contact-title">
      <h2 id="contact-title" className={styles.title}>
        {t("title")}
      </h2>

      {number ? (
        <div className={styles.buttons}>
          <a
            href={whatsappUrl(number, waText)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.btn} ${styles.whatsapp}`}
            data-testid="whatsapp-link"
          >
            <MessageCircle size={22} aria-hidden="true" />
            {t("whatsapp")}
          </a>
          <a href={telUrl(number)} className={`${styles.btn} ${styles.call}`} data-testid="call-link">
            <Phone size={20} aria-hidden="true" />
            {t("call")} +91 {number}
          </a>
        </div>
      ) : (
        <p className={styles.noPhone}>{t("noPhone")}</p>
      )}

      <InquiryForm seller={seller} product={product} heading={number ? t("orMessage") : t("sendMessage")} />
    </section>
  );
}
