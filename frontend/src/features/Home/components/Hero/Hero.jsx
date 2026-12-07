import Image from "next/image";
import { useTranslations } from "next-intl";
import { Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Highlight from "../Highlight/Highlight";
import { HERO_PROOF_PHOTOS } from "../../data/home.data";
import styles from "./Hero.module.scss";

export default function Hero() {
  const t = useTranslations("home.hero");

  return (
    <section className={styles.hero}>
      <div className={styles.panel} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.text}>
          <Highlight
            as="h1"
            className={styles.title}
            before={t("title1")}
            highlight={t("highlight")}
            after={t("title2")}
          />
          <p className={styles.lead}>{t("lead")}</p>

          <div className={styles.actions}>
            <Link href="/courses" className={styles.primary}>
              {t("ctaCourses")}
            </Link>
            <Link href="/marketplace" className={styles.secondary}>
              <span className={styles.storeIcon} aria-hidden="true">
                <Store size={20} />
              </span>
              {t("ctaMarket")}
            </Link>
          </div>

          <div className={styles.proof}>
            <div className={styles.avatars} aria-hidden="true">
              {HERO_PROOF_PHOTOS.map((src) => (
                <Image key={src} src={src} alt="" width={48} height={48} className={styles.avatar} />
              ))}
            </div>
            <p>{t("proof")}</p>
          </div>
        </div>

        <div className={styles.photoCol}>
          <Image
            src="/images/home/hero-embroidery.jpg"
            alt={t("photoAlt")}
            width={1000}
            height={750}
            priority
            sizes="(max-width: 859px) 100vw, 560px"
            className={styles.photo}
          />
          <div className={styles.floatCard}>
            <Image src="/images/home/mango-pickle.jpg" alt="" width={60} height={60} className={styles.floatThumb} />
            <div className={styles.floatText}>
              <strong>{t("cardItem")}</strong>
              <span>{t("cardShop")}</span>
            </div>
            <span className={styles.floatChip}>{t("cardCta")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
