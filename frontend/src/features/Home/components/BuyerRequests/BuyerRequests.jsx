"use client";

import { useTranslations } from "next-intl";
import { Clock, Lock, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { listLatestBuyRequests } from "@/lib/buyRequestApi";
import { BOARD_PATH, NEW_PATH } from "@/features/BuyRequests/data/buyRequests.data";
import Highlight from "../Highlight/Highlight";
import { useHomeList } from "../../hooks/useHomeList";
import { HOME_LIMITS } from "../../data/home.data";
import styles from "./BuyerRequests.module.scss";

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole days from today (local calendar) to the needed-by date; never negative.
function daysUntil(dateValue) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateValue);
  target.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((target - today) / DAY_MS));
}

export default function BuyerRequests() {
  const t = useTranslations("home.requests");
  const tOcc = useTranslations("occupations");
  const tUnits = useTranslations("units");
  const tStates = useTranslations("states");
  const { items, isLoading, error } = useHomeList(
    () => listLatestBuyRequests(HOME_LIMITS.requests),
    (body) => body?.data || [],
  );

  return (
    <section className={styles.section} aria-labelledby="requests-title">
      <div className={styles.inner}>
        <div className={styles.intro}>
          <Highlight
            id="requests-title"
            className={styles.title}
            before={t("title1")}
            highlight={t("highlight")}
            after={t("title2")}
          />
          <p className={styles.lead}>{t("lead")}</p>
          <div className={styles.ctas}>
            <Link href={BOARD_PATH} className={styles.primary}>
              {t("cta")}
            </Link>
            <Link href={NEW_PATH} className={styles.postLink}>
              {t("post")}
            </Link>
          </div>
          <p className={styles.privacy}>
            <Lock size={18} aria-hidden="true" />
            {t("privacy")}
          </p>
        </div>

        <div className={styles.listWrap}>
          {error && <p className={styles.message}>{t("error")}</p>}
          {!error && !isLoading && items.length === 0 && <p className={styles.message}>{t("empty")}</p>}
          <ul className={styles.grid}>
            {isLoading &&
              Array.from({ length: HOME_LIMITS.requests }, (_, i) => (
                <li key={i} className={`${styles.card} ${styles.skeleton}`} aria-hidden="true" />
              ))}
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
                    {req.district}, {tStates.has(req.state) ? tStates(req.state) : req.state}
                  </span>
                  <div className={styles.cardBottom}>
                    <span className={styles.qty}>
                      <span>{t("qty")}</span>
                      <b>
                        {req.quantity.toLocaleString("en-IN")} {tUnits.has(req.unit) ? tUnits(req.unit) : req.unit}
                      </b>
                    </span>
                    <Link href={BOARD_PATH} className={styles.contact}>
                      {t("contact")}
                    </Link>
                  </div>
                </li>
              ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
