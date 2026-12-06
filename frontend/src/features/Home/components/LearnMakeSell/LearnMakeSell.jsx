"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, BookOpen, Hammer, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";
// Same card layout as "How to join"; only the background and the buttons are new.
import howStyles from "../HowToJoin/HowToJoin.module.scss";
import styles from "./LearnMakeSell.module.scss";

const icons = [BookOpen, Hammer, Store];

export default function LearnMakeSell() {
  const t = useTranslations("home.learnMakeSell");
  const { user, isLoading } = useAuth();
  const steps = t.raw("steps");

  return (
    <section id="learn-make-sell" className={`${howStyles.section} ${styles.section}`}>
      <header>
        <p>{t("eyebrow")}</p>
        <h2>{t("title")}</h2>
        <span>{t("description")}</span>
      </header>
      <div className={howStyles.steps}>
        {steps.map((step, index) => {
          const Icon = icons[index];
          return (
            <article key={step.number}>
              <span className={howStyles.number}>{step.number}</span>
              <span className={howStyles.icon}>
                <Icon size={25} />
              </span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          );
        })}
      </div>
      <div className={styles.actions}>
        <Link href="/marketplace" className={styles.primary}>
          {t("marketplaceButton")} <Store size={18} />
        </Link>
        {!isLoading && !user && (
          <Link href="/register" className={styles.secondary}>
            {t("registerButton")} <ArrowRight size={18} />
          </Link>
        )}
      </div>
    </section>
  );
}
