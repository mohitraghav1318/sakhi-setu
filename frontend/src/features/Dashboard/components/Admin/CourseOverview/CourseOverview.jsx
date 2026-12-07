"use client";

import { useTranslations } from "next-intl";
import { BookOpen, TrendingUp, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import Highlight from "@/features/Home/components/Highlight/Highlight";
import section from "../overview.module.scss";
import styles from "./CourseOverview.module.scss";

const TOP = 6;

export default function CourseOverview({ stats, isLoading, error }) {
  const t = useTranslations("dashboard.admin.courses");
  const tOcc = useTranslations("occupations");

  const top = [...(stats?.courses || [])].sort((a, b) => b.enrollmentCount - a.enrollmentCount).slice(0, TOP);
  const max = Math.max(1, ...top.map((c) => c.enrollmentCount));

  const tiles = [
    { key: "courses", icon: BookOpen, tone: section.indigo, value: stats?.totalCourses },
    { key: "enrollments", icon: TrendingUp, tone: section.marigold, value: stats?.totalEnrollments },
    { key: "learners", icon: Users, tone: section.leaf, value: stats?.totalUniqueEnrolledUsers },
  ];

  return (
    <section className={section.section} aria-labelledby="admin-courses-title">
      <div className={section.head}>
        <div className={section.headText}>
          <Highlight
            id="admin-courses-title"
            className={section.title}
            before={t("title1")}
            highlight={t("highlight")}
            after={t("title2")}
          />
          <p className={section.lead}>{t("lead")}</p>
        </div>
        <Link href="/admin/courses" className={section.allLink}>
          {t("manage")} →
        </Link>
      </div>

      {error && !stats ? (
        <p className={section.message} role="alert">{t("error")}</p>
      ) : (
        <div className={styles.row}>
          <ul className={styles.tiles}>
            {tiles.map(({ key, icon: Icon, tone, value }) => (
              <li key={key} className={styles.tile}>
                <span className={`${styles.tileIcon} ${tone}`} aria-hidden="true">
                  <Icon size={24} />
                </span>
                <span className={styles.tileText}>
                  <span className={styles.tileValue}>{isLoading ? "…" : (value ?? 0)}</span>
                  <span className={styles.tileLabel}>{t(`tiles.${key}`)}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className={styles.breakdown}>
            <div className={styles.breakdownHead}>
              <h3 className={styles.breakdownTitle}>{t("breakdown.title")}</h3>
              <span className={styles.breakdownNote}>{t("breakdown.note")}</span>
            </div>
            {!isLoading && top.length === 0 ? (
              <p className={section.message}>{t("breakdown.empty")}</p>
            ) : (
              <ul className={styles.bars}>
                {top.map((course) => {
                  const pct = Math.round((course.enrollmentCount / max) * 100);
                  return (
                    <li key={course.id} className={styles.bar}>
                      <div className={styles.barMeta}>
                        <span className={styles.barName}>
                          <span className={styles.tag}>
                            {tOcc.has(course.category) ? tOcc(course.category) : course.category}
                          </span>
                          <span className={styles.barTitle}>{course.title}</span>
                        </span>
                        <span className={styles.barCount}>{t("breakdown.learners", { count: course.enrollmentCount })}</span>
                      </div>
                      <div
                        className={styles.track}
                        role="progressbar"
                        aria-label={course.title}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div className={styles.fill} style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
