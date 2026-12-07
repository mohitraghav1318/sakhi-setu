"use client";

import { useTranslations } from "next-intl";
import { Clock, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Highlight from "@/features/Home/components/Highlight/Highlight";
import { BOARD_PATH } from "@/features/BuyRequests/data/buyRequests.data";
import { useBuyerNeeds } from "./hooks/useBuyerNeeds";
import styles from "./BuyerNeeds.module.scss";

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole days from today (local calendar) to the needed-by date; never negative.
function daysUntil(dateValue) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateValue);
  target.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((target - today) / DAY_MS));
}

export default function BuyerNeeds({ user }) {
  const t = useTranslations("dashboard.member.buyers");
  const tOcc = useTranslations("occupations");
  const tUnits = useTranslations("units");
  const tStates = useTranslations("states");
  const { items, isLoading, error } = useBuyerNeeds(user);

  return (
    <section className={styles.section} aria-labelledby="buyer-needs-title">
      <div className={styles.head}>
        <div className={styles.headText}>
          <Highlight
            id="buyer-needs-title"
            className={styles.title}
            before={t("title1")}
            highlight={t("highlight")}
            after={t("title2")}
          />
          <p className={styles.lead}>{t("lead")}</p>
        </div>
        <Link href={BOARD_PATH} className={styles.allLink}>
          {t("all")} →
        </Link>
      </div>

      {error ? (
        <p className={styles.message} role="alert">{t("error")}</p>
      ) : !isLoading && items.length === 0 ? (
        <div className={styles.empty}>
          <p>{t("empty")}</p>
          <Link href={BOARD_PATH} className={styles.allLink}>
            {t("all")} →
          </Link>
        </div>
      ) : (
        <ul className={styles.grid}>
          {isLoading &&
            [0, 1].map((i) => <li key={i} className={`${styles.card} ${styles.skeleton}`} aria-hidden="true" />)}
          {!isLoading &&
            items.map((req) => (
              <li key={req.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.tag}>{tOcc.has(req.category) ? tOcc(req.category) : req.category}</span>
                  <span className={styles.due}>
                    <Clock size={16} aria-hidden="true" />
                    {req.neededBy ? t("due", { days: daysUntil(req.neededBy) }) : t("noDeadline")}
                  </span>
                </div>
                <strong className={styles.cardTitle}>{req.title}</strong>
                <span className={styles.place}>
                  <MapPin size={16} aria-hidden="true" />
                  {[req.district, req.state ? (tStates.has(req.state) ? tStates(req.state) : req.state) : null]
                    .filter(Boolean)
                    .join(", ") || t("anywhere")}
                </span>
                <div className={styles.cardBottom}>
                  <span className={styles.qty}>
                    <span>{t("qty")}</span>
                    <b>
                      {Number(req.quantity).toLocaleString("en-IN")} {tUnits.has(req.unit) ? tUnits(req.unit) : req.unit}
                    </b>
                  </span>
                  <Link href={BOARD_PATH} className={styles.contact}>
                    {t("contact")}
                  </Link>
                </div>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}
