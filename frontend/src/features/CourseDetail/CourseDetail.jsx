"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { ArrowLeft, ArrowRight, Check, MessageSquare, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import styles from "./CourseDetail.module.scss";
import { useCourseDetail } from "./hooks/useCourseDetail";
import { useCourseEnrollment } from "./hooks/useCourseEnrollment";
import CourseDescription from "./components/CourseDescription/CourseDescription";
import DoubtBot from "./components/DoubtBot/DoubtBot";
import SkillProducts from "./components/SkillMarket/SkillProducts";
import StartSellingCta from "./components/SkillMarket/StartSellingCta";

const TABS = ["lesson", "about", "community", "ai"];
const TAB_KEYS = { lesson: "tabLesson", about: "tabAbout", community: "tabCommunity", ai: "tabAi" };

export default function CourseDetail({ courseId }) {
  const t = useTranslations("courses");
  const tCommunity = useTranslations("community");
  const tOcc = useTranslations("occupations");
  const tBuyer = useTranslations("buyRequests.courses");
  const router = useRouter();
  const pathname = usePathname();
  const { course, isLoading, error } = useCourseDetail(courseId);
  const { user, isLoading: isAuthLoading } = useAuth();
  // Buyers can browse courses but cannot enroll (the API answers 403), so the
  // enrollment status is never loaded for them.
  const isBuyer = user?.role === "BUYER";
  const isAdmin = user?.role === "ADMIN";
  const {
    isEnrolled,
    isLoading: isEnrollmentLoading,
    isMutating,
    error: enrollmentError,
    toggleEnrollment,
  } = useCourseEnrollment(courseId, !isAuthLoading && Boolean(user) && !isBuyer);
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [tab, setTab] = useState("lesson");

  const lessons = useMemo(
    () => [...(course?.lessons || [])].sort((first, second) => first.order - second.order),
    [course]
  );

  if (isLoading) {
    return (
      <main className={styles.page}>
        <div className={styles.inner}>
          <div className={styles.layout}>
            <div className={`${styles.skeleton} ${styles.skeletonPlayer}`} />
            <div className={`${styles.skeleton} ${styles.skeletonAside}`} />
          </div>
        </div>
      </main>
    );
  }

  if (error || !course) {
    return (
      <main className={styles.page}>
        <div className={styles.inner}>
          <div className={styles.stateCard} role={error ? "alert" : undefined}>
            <p>{error || t("detail.notFound")}</p>
            <Link href="/courses" className={styles.backLink}>
              <ArrowLeft size={18} aria-hidden="true" /> {t("detail.backToCourses")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const selectedIndex = Math.max(0, lessons.findIndex((lesson) => lesson.id === selectedLessonId));
  const selectedLesson = lessons[selectedIndex];
  const nextLesson = lessons[selectedIndex + 1];
  const category = tOcc.has(course.category) ? tOcc(course.category) : course.category;
  const canUseMemberTools = isAdmin || isEnrolled;

  const handleEnroll = () => {
    if (!user) {
      router.push(`/register?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    toggleEnrollment();
  };

  const pickLesson = (lessonId) => {
    setSelectedLessonId(lessonId);
    setTab("lesson");
  };

  const joinPrompt = (
    <div className={styles.panel}>
      <p className={styles.panelText}>{t("detail.joinToUnlock")}</p>
      {!isAdmin && !isBuyer && !isEnrolled && (
        <button
          type="button"
          className={styles.enrollBtn}
          onClick={handleEnroll}
          disabled={isEnrollmentLoading || isMutating}
        >
          {t("detail.enrollShort")}
        </button>
      )}
    </div>
  );

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <Link href="/courses" className={styles.backLink}>
          <ArrowLeft size={18} aria-hidden="true" /> {t("detail.backToCourses")}
        </Link>

        <div className={styles.layout}>
          <div className={styles.mainCol}>
            {selectedLesson ? (
              <div className={styles.player}>
                <iframe
                  src={`https://www.youtube.com/embed/${selectedLesson.videoId}`}
                  title={selectedLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className={styles.stateCard}>
                <p>{t("detail.noLessons")}</p>
              </div>
            )}

            <div className={styles.titleBlock}>
              <div className={styles.chips}>
                <span className={styles.chipCat}>{category}</span>
                <span className={styles.chipMeta}>
                  {t("list.lessonCount", { count: lessons.length })} · {t("detail.free")} · {t("detail.hindi")}
                </span>
              </div>
              <h1 className={styles.title}>{course.title}</h1>
              {selectedLesson && (
                <p className={styles.nowLine}>
                  <span className={styles.nowCount}>
                    {t("detail.lessonOf", { current: selectedIndex + 1, total: lessons.length })}
                  </span>{" "}
                  {selectedLesson.title}
                </p>
              )}
            </div>

            <div className={styles.tabs} role="tablist" aria-label={t("detail.tabsLabel")}>
              {TABS.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  id={`tab-${key}`}
                  aria-selected={tab === key}
                  aria-controls={`panel-${key}`}
                  className={`${styles.tab} ${tab === key ? styles.tabOn : ""}`}
                  onClick={() => setTab(key)}
                >
                  {t(`detail.${TAB_KEYS[key]}`)}
                </button>
              ))}
            </div>

            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className={styles.tabPanel}>
              {tab === "lesson" && (
                <>
                  {selectedLesson && <h2 className={styles.h2}>{selectedLesson.title}</h2>}
                  {selectedLesson?.content ? (
                    <p className={styles.lessonText}>{selectedLesson.content}</p>
                  ) : (
                    <p className={styles.muted}>{t("detail.noLessonNotes")}</p>
                  )}
                  {nextLesson && (
                    <button
                      type="button"
                      className={styles.nextBtn}
                      onClick={() => pickLesson(nextLesson.id)}
                    >
                      {t("detail.nextLesson")} <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  )}
                </>
              )}

              {tab === "about" && course.description && <CourseDescription description={course.description} />}

              {tab === "community" &&
                (canUseMemberTools ? (
                  <div className={styles.panel}>
                    <p className={styles.panelText}>{t("detail.communityBody")}</p>
                    <Link href={`/courses/${courseId}/community`} className={styles.primaryBtn}>
                      <MessageSquare size={18} aria-hidden="true" /> {tCommunity("openCommunity")}
                    </Link>
                  </div>
                ) : (
                  joinPrompt
                ))}

              {tab === "ai" && (canUseMemberTools ? <DoubtBot courseId={courseId} /> : joinPrompt)}
            </div>
          </div>

          <aside className={styles.aside} aria-labelledby="lessons-title">
            <div className={styles.asideHead}>
              <h2 id="lessons-title" className={styles.asideTitle}>{t("detail.playlistTitle")}</h2>

              {isAdmin ? (
                <p className={styles.notice}>
                  <ShieldAlert size={18} aria-hidden="true" /> {t("detail.adminEnrollHint")}
                </p>
              ) : isBuyer ? (
                <p className={styles.notice} data-testid="buyer-course-note">
                  <ShieldAlert size={18} aria-hidden="true" /> {tBuyer("buyerNote")}
                </p>
              ) : isEnrolled ? (
                <div className={styles.enrolledRow}>
                  <span className={styles.enrolledNote}>
                    <Check size={18} aria-hidden="true" /> {t("detail.enrolledNote")}
                  </span>
                  <button
                    type="button"
                    className={styles.unenrollBtn}
                    onClick={handleEnroll}
                    disabled={isMutating}
                  >
                    {t("detail.unenroll")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={styles.enrollBtn}
                  onClick={handleEnroll}
                  disabled={isEnrollmentLoading || isMutating}
                >
                  {t("detail.enrollShort")}
                </button>
              )}

              {enrollmentError && (
                <span className={styles.error} role="alert">
                  {t(`detail.enrollmentErrors.${enrollmentError}`)}
                </span>
              )}
            </div>

            {lessons.length > 0 && (
              <ol className={styles.lessonList}>
                {lessons.map((lesson, index) => {
                  const isCurrent = index === selectedIndex;
                  return (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        className={`${styles.lesson} ${isCurrent ? styles.lessonOn : ""}`}
                        aria-current={isCurrent ? "true" : undefined}
                        onClick={() => pickLesson(lesson.id)}
                      >
                        <span className={styles.lessonNo} aria-hidden="true">{index + 1}</span>
                        <span className={styles.lessonTitle}>{lesson.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </aside>
        </div>

        {user?.role === "SHG_MEMBER" && isEnrolled && <StartSellingCta />}

        {tOcc.has(course.category) && <SkillProducts category={course.category} />}
      </div>
    </main>
  );
}
