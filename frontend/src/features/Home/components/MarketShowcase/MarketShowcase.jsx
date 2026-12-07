"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cldUrl } from "@/lib/cloudinaryImage";
import { listCategories, listProducts } from "@/lib/marketplaceApi";
import { IMG_WIDTH, productPath } from "@/features/Marketplace/data/marketplace.data";
import Highlight from "../Highlight/Highlight";
import { useHomeList } from "../../hooks/useHomeList";
import { HOME_LIMITS } from "../../data/home.data";
import styles from "./MarketShowcase.module.scss";

const MAX_CHIPS = 5;

export default function MarketShowcase() {
  const t = useTranslations("home.market");
  const tOcc = useTranslations("occupations");
  const tUnits = useTranslations("units");
  const [category, setCategory] = useState("");

  const categories = useHomeList(listCategories, (body) => (body?.data || []).slice(0, MAX_CHIPS));
  const products = useHomeList(
    () => listProducts({ category, sort: "newest", page: 1, limit: HOME_LIMITS.products }),
    (body) => body?.data?.items || [],
    category,
  );

  const chips = [{ category: "", label: t("allChip") }].concat(
    categories.items.map((c) => ({ category: c.category, label: tOcc.has(c.category) ? tOcc(c.category) : c.category })),
  );

  return (
    <section className={styles.section} aria-labelledby="market-title">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div className={styles.headText}>
            <Highlight id="market-title" className={styles.title} before={t("title1")} highlight={t("highlight")} />
            <p className={styles.lead}>{t("lead")}</p>
          </div>
          <Link href="/marketplace" className={styles.allLink}>
            {t("all")} →
          </Link>
        </div>

        {chips.length > 1 && (
          <div className={styles.chips} role="group" aria-label={t("filterLabel")}>
            {chips.map((chip) => (
              <button
                key={chip.category || "all"}
                type="button"
                className={`${styles.chip} ${chip.category === category ? styles.chipActive : ""}`}
                aria-pressed={chip.category === category}
                onClick={() => setCategory(chip.category)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}

        {products.error && <p className={styles.message}>{t("error")}</p>}
        {!products.error && !products.isLoading && products.items.length === 0 && (
          <p className={styles.message}>{t("empty")}</p>
        )}

        <div className={styles.grid}>
          {products.isLoading &&
            Array.from({ length: HOME_LIMITS.products }, (_, i) => (
              <div key={i} className={`${styles.card} ${styles.skeleton}`} aria-hidden="true" />
            ))}
          {!products.isLoading &&
            products.items.map((product) => {
              const image = product.images?.[0];
              const seller = product.seller;
              return (
                <Link key={product.id} href={productPath(product.id)} className={styles.card}>
                  <span className={styles.media}>
                    {image && (
                      // Plain <img>: Cloudinary resizes it (cldUrl), same as ProductCard.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cldUrl(image.url, IMG_WIDTH.card)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={styles.image}
                      />
                    )}
                  </span>
                  <span className={styles.body}>
                    <strong className={styles.cardTitle}>{product.title}</strong>
                    {seller && (
                      <span className={styles.shop}>
                        {seller.shopName} · {seller.district}
                      </span>
                    )}
                    <span className={styles.bottom}>
                      <span>
                        <b className={styles.price}>₹{product.price.toLocaleString("en-IN")}</b>{" "}
                        <span className={styles.unit}>/ {tUnits(product.unit)}</span>
                      </span>
                      {seller?.whatsappNumber ? (
                        <span className={`${styles.contact} ${styles.contactWa}`}>{t("whatsapp")}</span>
                      ) : (
                        <span className={`${styles.contact} ${styles.contactMsg}`}>{t("message")}</span>
                      )}
                    </span>
                  </span>
                </Link>
              );
            })}
        </div>
      </div>
    </section>
  );
}
