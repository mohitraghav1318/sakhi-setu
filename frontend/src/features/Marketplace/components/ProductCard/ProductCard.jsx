"use client";

import { useTranslations } from "next-intl";
import { ImageOff, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cldUrl } from "@/lib/cloudinaryImage";
import { IMG_WIDTH, productPath } from "../../data/marketplace.data";
import styles from "./ProductCard.module.scss";

// Public product card. The whole card is one link to the product page.
// `seller` is the item's own seller (list) or the page's seller (shop / more-from-shop).
export default function ProductCard({ product, seller }) {
  const t = useTranslations("marketplace.card");
  const tUnits = useTranslations("units");
  const tStates = useTranslations("states");
  const image = product.images?.[0];
  const stateText = seller && (tStates.has(seller.state) ? tStates(seller.state) : seller.state);

  return (
    <Link href={productPath(product.id)} className={styles.card}>
      <div className={styles.media}>
        {image ? (
          // Plain <img>: Cloudinary does the resizing (cldUrl); next/image would need remotePatterns.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cldUrl(image.url, IMG_WIDTH.card)}
            alt={product.title}
            width={400}
            height={300}
            loading="lazy"
            decoding="async"
            className={styles.image}
          />
        ) : (
          <div className={styles.placeholder}>
            <ImageOff size={32} aria-hidden="true" />
            <span>{t("noPhoto")}</span>
          </div>
        )}
        {!product.isAvailable && <span className={styles.badge}>{t("outOfStock")}</span>}
      </div>
      <div className={styles.body}>
        <h3 className={styles.title}>{product.title}</h3>
        <p className={styles.price}>
          {tUnits(`per.${product.unit}`, { price: product.price.toLocaleString("en-IN") })}
        </p>
        {seller && (
          <p className={styles.location}>
            <MapPin size={14} aria-hidden="true" />
            <span>
              {seller.district}, {stateText}
            </span>
          </p>
        )}
      </div>
    </Link>
  );
}
