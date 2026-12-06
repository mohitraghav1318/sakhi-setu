"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import ProductGrid from "@/features/Marketplace/components/ProductGrid/ProductGrid";
import { MARKETPLACE_PATH } from "@/features/Marketplace/data/marketplace.data";
import { useSkillProducts } from "./hooks/useSkillProducts";
import styles from "./SkillMarket.module.scss";

// "Products made with this skill": same-category public products.
// Hidden while loading, when there are none, or when the request fails.
export default function SkillProducts({ category }) {
  const t = useTranslations("courses.skillMarket");
  const products = useSkillProducts(category);

  if (products.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="skill-products-title">
      <div className={styles.header}>
        <h2 id="skill-products-title" className={styles.title}>
          <Store size={20} aria-hidden="true" /> {t("productsTitle")}
        </h2>
        <Link
          href={{ pathname: MARKETPLACE_PATH, query: { category } }}
          className={styles.seeAll}
        >
          {t("seeAll")} <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <ProductGrid products={products} />
    </section>
  );
}
