"use client";

import { useTranslations } from "next-intl";
import { Play } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { listCourses } from "@/lib/courseApi";
import { useHomeList } from "../../hooks/useHomeList";
import { HOME_LIMITS } from "../../data/home.data";
import styles from "./PopularCourses.module.scss";

// First lesson's thumbnail, else YouTube's own thumbnail for its video.
function thumbnailOf(course) {
  const lesson = [...(course.lessons || [])].sort((a, b) => a.order - b.order)[0];
  if (!lesson) return null;
  return lesson.thumbnailUrl || (lesson.videoId ? `https://i.ytimg.com/vi/${lesson.videoId}/hqdefault.jpg` : null);
}

export default function PopularCourses() {
  const t = useTranslations("home.courses");
  const tOcc = useTranslations("occupations");
  const { items, isLoading, error } = useHomeList(
    listCourses,
    (body) => (body?.data || []).slice(0, HOME_LIMITS.courses),
  );

  return (
    <section className={styles.section} aria-labelledby="courses-title">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div className={styles.headText}>
            <h2 id="courses-title" className={styles.title}>{t("title")}</h2>
            <p className={styles.lead}>{t("lead")}</p>
          </div>
          <Link href="/courses" className={styles.allLink}>
            {t("all")} →
          </Link>
        </div>

        {error && <p className={styles.message}>{t("error")}</p>}
        {!error && !isLoading && items.length === 0 && <p className={styles.message}>{t("empty")}</p>}

        <div className={styles.row}>
          {isLoading &&
            Array.from({ length: HOME_LIMITS.courses }, (_, i) => (
              <div key={i} className={`${styles.card} ${styles.skeleton}`} aria-hidden="true" />
            ))}
          {!isLoading &&
            items.map((course) => {
              const thumb = thumbnailOf(course);
              return (
                <Link key={course.id} href={`/courses/${course.id}`} className={styles.card}>
                  <span className={styles.media}>
                    {thumb ? (
                      // Plain <img>: YouTube thumbnails are remote and already sized.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" loading="lazy" decoding="async" className={styles.thumb} />
                    ) : (
                      <span className={styles.thumbEmpty} />
                    )}
                    <span className={styles.tag}>{tOcc.has(course.category) ? tOcc(course.category) : course.category}</span>
                    <span className={styles.play} aria-hidden="true">
                      <Play size={18} fill="currentColor" />
                    </span>
                  </span>
                  <span className={styles.body}>
                    <strong className={styles.cardTitle}>{course.title}</strong>
                    <span className={styles.desc}>{course.description}</span>
                    <span className={styles.meta}>{t("meta")}</span>
                  </span>
                </Link>
              );
            })}
        </div>
      </div>
    </section>
  );
}
