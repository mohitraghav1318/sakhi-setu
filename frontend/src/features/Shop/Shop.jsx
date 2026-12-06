"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft, MapPin, PackageOpen, Store, WifiOff } from "lucide-react";
import { Link } from "@/i18n/navigation";
import ContactBlock from "@/features/Marketplace/components/ContactBlock/ContactBlock";
import ProductGrid from "@/features/Marketplace/components/ProductGrid/ProductGrid";
import InfoScreen from "@/features/Marketplace/components/InfoScreen/InfoScreen";
import { MARKETPLACE_PATH } from "@/features/Marketplace/data/marketplace.data";
import { useShop } from "./hooks/useShop";
import styles from "./Shop.module.scss";

// /shop/[sellerId] — public shop page: header, contact, products.
export default function Shop({ sellerId }) {
  const t = useTranslations("marketplace.shop");
  const tDetail = useTranslations("marketplace.detail");
  const tBrowse = useTranslations("marketplace.browse");
  const tStates = useTranslations("states");
  const { status, shop, retry } = useShop(sellerId);

  let body;
  if (status === "loading") {
    body = <InfoScreen loading text={t("loading")} />;
  } else if (status === "notFound") {
    body = (
      <InfoScreen
        icon={Store}
        title={t("notFoundTitle")}
        text={t("notFoundText")}
        actionText={tDetail("backToMarket")}
        href={MARKETPLACE_PATH}
      />
    );
  } else if (status === "error") {
    body = <InfoScreen icon={WifiOff} text={tDetail("loadError")} actionText={tBrowse("retry")} onAction={retry} />;
  } else {
    const stateText = tStates.has(shop.state) ? tStates(shop.state) : shop.state;
    body = (
      <div className={styles.layout}>
        <div className={styles.side}>
          <header className={styles.header}>
            <span className={styles.icon} aria-hidden="true">
              <Store size={28} />
            </span>
            <div className={styles.headerInfo}>
              <h1 className={styles.name}>{shop.shopName}</h1>
              <p className={styles.location}>
                <MapPin size={16} aria-hidden="true" />
                {shop.district}, {stateText}
              </p>
            </div>
            {shop.bio && <p className={styles.bio}>{shop.bio}</p>}
          </header>
          <ContactBlock seller={shop} />
        </div>

        <section className={styles.products} aria-labelledby="shop-products-title">
          <h2 id="shop-products-title" className={styles.sectionTitle}>
            {t("products")} ({shop.products.length})
          </h2>
          {shop.products.length > 0 ? (
            <ProductGrid products={shop.products} seller={shop} />
          ) : (
            <InfoScreen icon={PackageOpen} text={t("noProducts")} />
          )}
        </section>
      </div>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href={MARKETPLACE_PATH} className={styles.back}>
          <ArrowLeft size={18} aria-hidden="true" />
          {tDetail("back")}
        </Link>
        {body}
      </div>
    </main>
  );
}
