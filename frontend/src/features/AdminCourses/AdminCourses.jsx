"use client";

import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Store } from "lucide-react";
import CourseForm from "./components/CourseForm/CourseForm";
import CourseList from "./components/CourseList/CourseList";
import styles from "./AdminCourses.module.scss";
import { ADMIN_COURSES_NAMESPACE, LOADING_MESSAGE } from "./data";
import { useAdminCourses } from "./hooks/useAdminCourses";

export default function AdminCourses() {
  const { user, isLoading } = useAdminCourses();
  const router = useRouter();
  const t = useTranslations(ADMIN_COURSES_NAMESPACE);
  const tAdminMarket = useTranslations("adminMarketplace");

  if (isLoading) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.loadingContainer} role="status">
            <div className={styles.spinner} />
            <p>{LOADING_MESSAGE}</p>
          </div>
        </div>
      </main>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  function handleCourseCreated(course) {
    router.push(`/admin/courses/${course.id}`);
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1>{t("title")}</h1>
          <p className={styles.subtitle}>{t("subtitle")}</p>
          <Link href="/admin/marketplace" className={styles.marketLink}>
            <Store size={15} aria-hidden="true" /> {tAdminMarket("title")}
          </Link>
        </header>
        <div className={styles.content}>
          <CourseForm onSuccess={handleCourseCreated} />
          <CourseList />
        </div>
      </div>
    </main>
  );
}

