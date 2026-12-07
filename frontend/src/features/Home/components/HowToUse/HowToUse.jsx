"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Highlight from "../Highlight/Highlight";
import { HOW_STEPS, HOW_TABS } from "../../data/home.data";
import styles from "./HowToUse.module.scss";

export default function HowToUse() {
  const t = useTranslations("home.how");
  const [active, setActive] = useState(HOW_TABS[0].key);
  const tab = HOW_TABS.find((item) => item.key === active) ?? HOW_TABS[0];
  const panel = (key) => t(`panels.${tab.key}.${key}`);

  return (
    <section id="how-to-use" className={styles.section} aria-labelledby="how-title">
      <div className={styles.inner}>
        <div className={styles.head}>
          <Highlight
            id="how-title"
            className={styles.title}
            before={t("title1")}
            highlight={t("highlight")}
            after={t("title2")}
          />
          <p className={styles.lead}>{t("lead")}</p>
        </div>

        <div className={styles.tabs} role="group" aria-label={t("tabsLabel")}>
          {HOW_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`${styles.tab} ${item.key === active ? styles.tabActive : ""}`}
              aria-pressed={item.key === active}
              onClick={() => setActive(item.key)}
            >
              <span className={styles.tabLabel}>{t(`tabs.${item.key}.label`)}</span>
              <span className={styles.tabDesc}>{t(`tabs.${item.key}.desc`)}</span>
            </button>
          ))}
        </div>

        <div className={styles.panel}>
          <div className={styles.photoWrap}>
            <Image
              key={tab.photo}
              src={tab.photo}
              alt={panel("photoAlt")}
              width={1000}
              height={750}
              sizes="(max-width: 859px) 100vw, 560px"
              className={styles.photo}
            />
            <span className={styles.caption}>{panel("caption")}</span>
          </div>

          <div className={styles.content}>
            <h3 className={styles.panelTitle}>{panel("title")}</h3>
            <ol className={styles.steps}>
              {HOW_STEPS.map((step, index) => (
                <li key={step} className={styles.step}>
                  <span className={styles.stepNum} aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className={styles.stepText}>
                    <strong>{panel(`steps.${step}.title`)}</strong>
                    <span>{panel(`steps.${step}.text`)}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className={styles.note}>{panel("note")}</p>
            <Link href={tab.href} className={styles.cta}>
              {panel("cta")}
              <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
