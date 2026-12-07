import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Highlight from "../Highlight/Highlight";
import { CTA_PHOTOS } from "../../data/home.data";
import styles from "./HomeCta.module.scss";

export default function HomeCta() {
  const t = useTranslations("home.cta");

  return (
    <section className={styles.section} aria-labelledby="cta-title">
      <div className={styles.box}>
        <div className={styles.text}>
          <Highlight id="cta-title" className={styles.title} before={t("title1")} highlight={t("highlight")} tone="dark" />
          <p className={styles.lead}>{t("lead")}</p>
          <div className={styles.buttons}>
            <Link href="/register" className={styles.primary}>
              {t("primary")}
            </Link>
            <Link href="/marketplace" className={styles.secondary}>
              {t("secondary")}
            </Link>
          </div>
        </div>
        <div className={styles.mosaic} aria-hidden="true">
          {CTA_PHOTOS.map((src) => (
            <Image key={src} src={src} alt="" width={300} height={150} sizes="240px" className={styles.photo} />
          ))}
        </div>
      </div>
    </section>
  );
}
