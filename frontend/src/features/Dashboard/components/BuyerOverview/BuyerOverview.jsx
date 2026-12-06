"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, ClipboardList, MapPin, Phone, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MINE_PATH, NEW_PATH } from "@/features/BuyRequests/data/buyRequests.data";
import { useOpenRequestCount } from "./hooks/useOpenRequestCount";
import styles from "./BuyerOverview.module.scss";

// Dashboard body for a BUYER: phone + location, and the "My Requests" card.
export default function BuyerOverview({ user }) {
  const t = useTranslations("buyRequests.dashboard");
  const tStates = useTranslations("states");
  const openCount = useOpenRequestCount();

  const stateText = user.state && tStates.has(user.state) ? tStates(user.state) : user.state;
  const location = [user.district, stateText].filter(Boolean).join(", ") || t("notSet");

  return (
    <>
      <section className={styles.info}>
        <div className={styles.infoCard}>
          <span className={styles.infoIcon} aria-hidden="true">
            <Phone size={22} />
          </span>
          <span className={styles.infoMeta}>
            <span className={styles.infoLabel}>{t("phone")}</span>
            <strong className={styles.infoValue}>{user.phone ? `+91 ${user.phone}` : t("notSet")}</strong>
          </span>
        </div>
        <div className={styles.infoCard}>
          <span className={styles.infoIcon} aria-hidden="true">
            <MapPin size={22} />
          </span>
          <span className={styles.infoMeta}>
            <span className={styles.infoLabel}>{t("location")}</span>
            <strong className={styles.infoValue}>{location}</strong>
          </span>
        </div>
      </section>

      <section className={styles.requests} aria-labelledby="buyer-requests-title">
        <span className={styles.requestsIcon} aria-hidden="true">
          <ClipboardList size={26} />
        </span>
        <span className={styles.requestsMeta}>
          <span id="buyer-requests-title" className={styles.requestsLabel}>
            {t("requestsTitle")}
          </span>
          <strong className={styles.requestsCount} data-testid="open-request-count">
            {openCount === null ? "..." : t("openCount", { count: openCount })}
          </strong>
          <Link href={MINE_PATH} className={styles.viewAll}>
            {t("viewAll")} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </span>
        <Link href={NEW_PATH} className={styles.postBtn}>
          <Plus size={20} aria-hidden="true" />
          {t("post")}
        </Link>
      </section>
    </>
  );
}
