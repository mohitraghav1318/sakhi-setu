"use client";

import { useTranslations } from "next-intl";
import { ImageOff } from "lucide-react";
import { cldUrl } from "@/lib/cloudinaryImage";
import { IMG_WIDTH } from "@/features/Marketplace/data/marketplace.data";
import { useGallery } from "./hooks/useGallery";
import styles from "./Gallery.module.scss";

// Main photo + tappable thumbnails (thumbnails only when there is more than one).
export default function Gallery({ images, title }) {
  const t = useTranslations("marketplace");
  const { active, activeIndex, select } = useGallery(images);

  if (!active) {
    return (
      <div className={`${styles.main} ${styles.placeholder}`}>
        <ImageOff size={48} aria-hidden="true" />
        <span>{t("card.noPhoto")}</span>
      </div>
    );
  }

  return (
    <div className={styles.gallery}>
      <div className={styles.main}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cldUrl(active.url, IMG_WIDTH.main)}
          alt={title}
          width={900}
          height={675}
          decoding="async"
          className={styles.mainImage}
        />
      </div>
      {images.length > 1 && (
        <ul className={styles.thumbs}>
          {images.map((image, i) => (
            <li key={image.id}>
              <button
                type="button"
                className={`${styles.thumb} ${i === activeIndex ? styles.thumbActive : ""}`}
                onClick={() => select(i)}
                aria-label={t("detail.photo", { n: i + 1 })}
                aria-pressed={i === activeIndex}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cldUrl(image.url, IMG_WIDTH.thumb)}
                  alt=""
                  width={80}
                  height={80}
                  loading="lazy"
                  decoding="async"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
