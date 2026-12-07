"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, Briefcase, MapPin, Pencil, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Highlight from "@/features/Home/components/Highlight/Highlight";
import ShopCard from "../ShopCard/ShopCard";
import styles from "./WelcomeSection.module.scss";

export default function WelcomeSection({ user, shop, hasCourses, onEditProfile }) {
  const t = useTranslations("dashboard.member");
  const tProfile = useTranslations("dashboard.profile");
  const tStates = useTranslations("states");
  const tOcc = useTranslations("occupations");

  const firstName = (user.name || "").trim().split(/\s+/)[0] || user.name;
  const stateText = user.state ? (tStates.has(user.state) ? tStates(user.state) : user.state) : null;
  const location = [user.district, stateText].filter(Boolean).join(", ");
  const occupation = user.occupation ? (tOcc.has(user.occupation) ? tOcc(user.occupation) : user.occupation) : null;

  const pills = [
    { icon: Users, text: user.shgName },
    { icon: MapPin, text: location },
    { icon: Briefcase, text: occupation },
  ];

  return (
    <section className={styles.welcome}>
      <div className={styles.panel} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.text}>
          <Highlight as="h1" className={styles.title} before={t("greeting")} highlight={firstName} />
          <p className={styles.lead}>{t("lead")}</p>

          <ul className={styles.pills}>
            {pills.map(({ icon: Icon, text }, i) => (
              <li key={i} className={styles.pill}>
                <Icon size={18} aria-hidden="true" className={styles.pillIcon} />
                {text || tProfile("notSet")}
              </li>
            ))}
          </ul>

          <div className={styles.actions}>
            {hasCourses ? (
              <a href="#my-courses" className={styles.primary}>
                {t("continue")}
                <ArrowRight size={20} aria-hidden="true" />
              </a>
            ) : (
              <Link href="/courses" className={styles.primary}>
                {t("explore")}
                <ArrowRight size={20} aria-hidden="true" />
              </Link>
            )}
            <button type="button" className={styles.edit} onClick={onEditProfile}>
              <span className={styles.editIcon} aria-hidden="true">
                <Pencil size={18} />
              </span>
              {t("editProfile")}
            </button>
          </div>
        </div>

        <div className={styles.shopCol}>
          <ShopCard {...shop} />
        </div>
      </div>
    </section>
  );
}
