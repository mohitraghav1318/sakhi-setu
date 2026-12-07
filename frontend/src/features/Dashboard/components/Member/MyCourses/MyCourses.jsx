"use client";

import { useTranslations } from "next-intl";
import { Play } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Highlight from "@/features/Home/components/Highlight/Highlight";
import styles from "./MyCourses.module.scss";

const SKELETONS = 3;

export default function MyCourses({ enrollments, isLoading, hasError }) {
  const t = useTranslations("dashboard.member.courses");
  const tOcc = useTranslations("occupations");

  return (
    <section id="my-courses" className={styles.section} aria-labelledby="my-courses-title">
      <div className={styles.head}>
        <div className={styles.headText}>
          <Highlight
            id="my-courses-title"
            className={styles.title}
            before={t("title1")}
            highlight={t("highlight")}
            after={t("title2")}
          />
          {!isLoading && !hasError && enrollments.length > 0 && (
            <p className={styles.lead}>{t("lead", { count: enrollments.length })}</p>
          )}
        </div>
        <Link href="/courses" className={styles.allLink}>
          {t("more")} →
        </Link>
      </div>

      {hasError ? (
        <p className={styles.message} role="alert">{t("error")}</p>
      ) : !isLoading && enrollments.length === 0 ? (
        <div className={styles.empty}>
          <p>{t("empty")}</p>
          <Link href="/courses" className={styles.primary}>
            {t("explore")}
          </Link>
        </div>
      ) : (
        <ul className={styles.grid}>
          {isLoading &&
            Array.from({ length: SKELETONS }, (_, i) => (
              <li key={i} className={`${styles.card} ${styles.skeleton}`} aria-hidden="true" />
            ))}
          {!isLoading &&
            enrollments.map((course) => (
              <li key={course.courseId}>
                <Link href={`/courses/${course.courseId}`} className={styles.card}>
                  <span className={styles.media}>
                    {course.thumbnailUrl ? (
                      // Plain <img>: YouTube thumbnails are remote and already sized.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={course.thumbnailUrl} alt="" loading="lazy" decoding="async" className={styles.thumb} />
                    ) : (
                      <span className={styles.thumbEmpty} />
                    )}
                    {course.category && (
                      <span className={styles.tag}>
                        {tOcc.has(course.category) ? tOcc(course.category) : course.category}
                      </span>
                    )}
                    <span className={styles.play} aria-hidden="true">
                      <Play size={18} fill="currentColor" />
                    </span>
                  </span>
                  <span className={styles.body}>
                    <strong className={styles.cardTitle}>{course.title}</strong>
                    <span className={styles.meta}>{t("meta")}</span>
                    <span className={styles.cta}>
                      {t("continue")}
                      <span aria-hidden="true">→</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}
