"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Search, X, Play, Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";
import styles from "./Courses.module.scss";
import { useCourses } from "./hooks/useCourses";
import { useMyEnrollmentIds } from "./hooks/useMyEnrollmentIds";
import { thumbnailOf } from "./data/courses.data";

const ALL = "ALL";

function CourseThumb({ course, className }) {
  const thumb = thumbnailOf(course);
  return thumb ? (
    // Plain <img>: YouTube thumbnails are remote and already sized.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={thumb} alt="" loading="lazy" decoding="async" className={className} />
  ) : (
    <span className={`${className} ${styles.thumbEmpty}`} />
  );
}

export default function Courses() {
  const t = useTranslations("courses");
  const tOcc = useTranslations("occupations");
  const { user } = useAuth();
  const { courses, isLoading, error } = useCourses();
  const enrolledIds = useMyEnrollmentIds(user?.role === "SHG_MEMBER");
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState(ALL);

  const categoryLabel = (key) => (tOcc.has(key) ? tOcc(key) : key);
  const lessonCount = (course) => course.lessons?.length ?? 0;

  // Only categories that actually have courses get a chip.
  const categories = [...new Set(courses.map((c) => c.category).filter(Boolean))];

  const query = searchQuery.trim().toLowerCase();
  const shown = courses.filter((course) => {
    if (category !== ALL && course.category !== category) return false;
    if (!query) return true;
    return (
      (course.title || "").toLowerCase().includes(query) ||
      (course.description || "").toLowerCase().includes(query)
    );
  });

  const continuing = courses.filter((course) => enrolledIds.includes(course.id));

  const resetFilters = () => {
    setSearchQuery("");
    setCategory(ALL);
  };

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <section className={styles.head} aria-labelledby="courses-title">
          <div className={styles.headRow}>
            <div className={styles.headText}>
              <h1 id="courses-title" className={styles.title}>
                {t("list.titleA")} <span className={styles.highlight}>{t("list.titleHl")}</span>
              </h1>
              <p className={styles.lead}>{t("list.lead")}</p>
            </div>

            <label className={styles.search}>
              <Search size={20} aria-hidden="true" />
              <span className={styles.srOnly}>{t("searchLabel")}</span>
              <input
                type="search"
                className={styles.searchInput}
                placeholder={t("list.searchPlaceholder")}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={() => setSearchQuery("")}
                  aria-label={t("list.clearSearch")}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </label>
          </div>

          {categories.length > 1 && (
            <div className={styles.chips} role="group" aria-label={t("list.categoryLabel")}>
              {[ALL, ...categories].map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`${styles.chip} ${category === key ? styles.chipOn : ""}`}
                  aria-pressed={category === key}
                  onClick={() => setCategory(key)}
                >
                  {key === ALL ? t("list.all") : categoryLabel(key)}
                </button>
              ))}
            </div>
          )}
        </section>

        {continuing.length > 0 && (
          <section className={styles.section} aria-labelledby="continue-title">
            <h2 id="continue-title" className={styles.h2}>{t("list.continueTitle")}</h2>
            <div className={styles.continueGrid}>
              {continuing.map((course) => (
                <Link key={course.id} href={`/courses/${course.id}`} className={styles.continueCard}>
                  <CourseThumb course={course} className={styles.continueThumb} />
                  <span className={styles.continueBody}>
                    <strong className={styles.continueTitle}>{course.title}</strong>
                    <span className={styles.continueMeta}>
                      {categoryLabel(course.category)} · {t("list.lessonCount", { count: lessonCount(course) })}
                    </span>
                  </span>
                  <span className={styles.continuePlay} aria-hidden="true">
                    <Play size={18} fill="currentColor" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className={styles.section} aria-labelledby="all-title">
          <div className={styles.sectionHead}>
            <h2 id="all-title" className={styles.h2}>{t("list.allTitle")}</h2>
            {!isLoading && !error && (
              <span className={styles.count}>{t("list.courseCount", { count: shown.length })}</span>
            )}
          </div>

          {error ? (
            <p className={styles.message} role="alert">{t("error")}</p>
          ) : isLoading ? (
            <div className={styles.grid} role="status" aria-label={t("loading")}>
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className={`${styles.card} ${styles.skeleton}`} aria-hidden="true" />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <p className={styles.empty}>{t("empty")}</p>
          ) : shown.length === 0 ? (
            <div className={styles.empty}>
              <p>{t("noResults")}</p>
              <button type="button" className={styles.resetBtn} onClick={resetFilters}>
                {t("list.reset")}
              </button>
            </div>
          ) : (
            <div className={styles.grid}>
              {shown.map((course) => {
                const isEnrolled = enrolledIds.includes(course.id);
                const isForYou = Boolean(user?.occupation) && course.category === user.occupation;
                return (
                  <Link key={course.id} href={`/courses/${course.id}`} className={styles.card}>
                    <span className={styles.media}>
                      <CourseThumb course={course} className={styles.thumb} />
                      <span className={styles.tag}>{categoryLabel(course.category)}</span>
                      {isForYou && <span className={styles.forYou}>{t("list.forYou")}</span>}
                      <span className={styles.play} aria-hidden="true">
                        <Play size={18} fill="currentColor" />
                      </span>
                    </span>
                    <span className={styles.body}>
                      <strong className={styles.cardTitle}>{course.title}</strong>
                      {course.description && <span className={styles.desc}>{course.description}</span>}
                      <span className={styles.footer}>
                        <span className={styles.meta}>
                          {t("list.lessonCount", { count: lessonCount(course) })} · {t("list.free")}
                        </span>
                        {isEnrolled && (
                          <span className={styles.enrolled}>
                            <Check size={16} aria-hidden="true" /> {t("list.enrolled")}
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
