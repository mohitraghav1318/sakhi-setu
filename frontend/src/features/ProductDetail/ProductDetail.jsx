"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft, CheckCircle2, PackageSearch, WifiOff, XCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import ContactBlock from "@/features/Marketplace/components/ContactBlock/ContactBlock";
import ProductGrid from "@/features/Marketplace/components/ProductGrid/ProductGrid";
import InfoScreen from "@/features/Marketplace/components/InfoScreen/InfoScreen";
import { MARKETPLACE_PATH } from "@/features/Marketplace/data/marketplace.data";
import Gallery from "./components/Gallery/Gallery";
import SellerCard from "./components/SellerCard/SellerCard";
import { useProductDetail } from "./hooks/useProductDetail";
import styles from "./ProductDetail.module.scss";

// /marketplace/[productId] — public product page.
export default function ProductDetail({ productId }) {
  const t = useTranslations("marketplace.detail");
  const tBrowse = useTranslations("marketplace.browse");
  const tUnits = useTranslations("units");
  const tOccupations = useTranslations("occupations");
  const { status, product, retry } = useProductDetail(productId);

  let body;
  if (status === "loading") {
    body = <InfoScreen loading text={t("loading")} />;
  } else if (status === "notFound") {
    body = (
      <InfoScreen
        icon={PackageSearch}
        title={t("notFoundTitle")}
        text={t("notFoundText")}
        actionText={t("backToMarket")}
        href={MARKETPLACE_PATH}
      />
    );
  } else if (status === "error") {
    body = <InfoScreen icon={WifiOff} text={t("loadError")} actionText={tBrowse("retry")} onAction={retry} />;
  } else {
    const { seller } = product;
    body = (
      <>
        <div className={styles.layout}>
          <div className={styles.left}>
            <Gallery images={product.images} title={product.title} />
          </div>

          <div className={styles.right}>
            <article className={styles.info}>
              <span className={styles.chip}>{tOccupations(product.category)}</span>
              <h1 className={styles.title}>{product.title}</h1>
              <p className={styles.price}>
                {tUnits(`per.${product.unit}`, { price: product.price.toLocaleString("en-IN") })}
              </p>
              <p className={styles.minOrder}>
                {t("minOrder", { qty: product.minOrderQty, unit: tUnits(product.unit) })}
              </p>
              <p className={`${styles.stock} ${product.isAvailable ? styles.inStock : styles.outStock}`}>
                {product.isAvailable ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <XCircle size={18} aria-hidden="true" />
                )}
                {product.isAvailable ? t("inStock") : t("outOfStock")}
              </p>
            </article>

            <ContactBlock seller={seller} product={product} />
          </div>

          <div className={styles.lower}>
            <section className={styles.description} aria-labelledby="desc-title">
              <h2 id="desc-title" className={styles.sectionTitle}>
                {t("description")}
              </h2>
              <p className={styles.descText}>{product.description}</p>
            </section>
            <SellerCard seller={seller} />
          </div>
        </div>

        {product.moreFromShop?.length > 0 && (
          <section className={styles.more} aria-labelledby="more-title">
            <h2 id="more-title" className={styles.sectionTitle}>
              {t("moreFromShop")}
            </h2>
            <ProductGrid products={product.moreFromShop} seller={seller} />
          </section>
        )}
      </>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href={MARKETPLACE_PATH} className={styles.back}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t("back")}
        </Link>
        {body}
      </div>
    </main>
  );
}
