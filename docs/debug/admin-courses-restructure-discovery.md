# Admin courses restructure: discovery report

Audit scope: source inspection only. No application code was changed. This report contains the verbatim contents of the files requested below as they existed during the audit.

## 1. Current `/admin/courses` page component

The App Router route file is `frontend/src/app/[locale]/admin/courses/page.js`. It renders the feature component at `frontend/src/features/AdminCourses/AdminCourses.jsx`, whose full contents are included immediately after the route file because it is the component that implements the page UI.

### `frontend/src/app/[locale]/admin/courses/page.js`

```js
import AdminCourses from "@/features/AdminCourses/AdminCourses";

export default function AdminCoursesPage() {
  return <AdminCourses />;
}
```

### `frontend/src/features/AdminCourses/AdminCourses.jsx`

```jsx
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import CourseForm from "./components/CourseForm/CourseForm";
import CourseList from "./components/CourseList/CourseList";
import styles from "./AdminCourses.module.scss";
import { ADMIN_COURSES_NAMESPACE, LOADING_MESSAGE } from "./data";
import { useAdminCourses } from "./hooks/useAdminCourses";

export default function AdminCourses() {
  const { user, isLoading } = useAdminCourses();
  const [courseListVersion, setCourseListVersion] = useState(0);
  const [editingCourse, setEditingCourse] = useState(null);
  const t = useTranslations(ADMIN_COURSES_NAMESPACE);

  if (isLoading) {
    return <p className={styles.loading} role="status">{LOADING_MESSAGE}</p>;
  }

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  function handleCourseSaved() {
    setEditingCourse(null);
    setCourseListVersion((version) => version + 1);
  }

  return (
    <main className={styles.page}>
      <h1>{t("title")}</h1>
      <CourseForm
        key={editingCourse?.id || "create"}
        initialCourse={editingCourse}
        onSuccess={handleCourseSaved}
        onCancel={() => setEditingCourse(null)}
      />
      <CourseList
        refreshTrigger={courseListVersion}
        onLessonAdded={() => setCourseListVersion((version) => version + 1)}
        onEditCourse={setEditingCourse}
      />
    </main>
  );
}
```

## 2. Child component rendering course cards/rows and lesson lists

The page uses `frontend/src/features/AdminCourses/components/CourseList/CourseList.jsx`. It maps `courses` and, within every card, maps `course.lessons`; it also mounts `LessonForm` for adding or editing lessons.

### `frontend/src/features/AdminCourses/components/CourseList/CourseList.jsx`

```jsx
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Button from "@/components/Button/Button";
import FormMessage from "@/components/FormMessage/FormMessage";
import { OCCUPATION_KEYS } from "@/features/Auth/Register/data/register.data";
import { deleteCourse, deleteLesson } from "@/lib/courseApi";
import LessonForm from "../LessonForm/LessonForm";
import styles from "./CourseList.module.scss";
import { useCourseList } from "./hooks/useCourseList";

export default function CourseList({ refreshTrigger, onLessonAdded, onEditCourse }) {
  const [expandedCourseId, setExpandedCourseId] = useState(null);
  const [editingLesson, setEditingLesson] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);
  const t = useTranslations("adminCourses");
  const tOccupations = useTranslations("occupations");
  const { courses, setCourses, isLoading, error } = useCourseList(refreshTrigger);

  if (isLoading) {
    return <p className={styles.status} role="status">{t("list.loading")}</p>;
  }

  if (error) {
    return <p className={styles.error} role="alert">{error}</p>;
  }

  if (courses.length === 0) {
    return <p className={styles.status}>{t("list.empty")}</p>;
  }

  function updateCourseLessons(courseId, updater) {
    setCourses((currentCourses) => currentCourses.map((course) => (
      course.id === courseId
        ? { ...course, lessons: updater(course.lessons || []) }
        : course
    )));
  }

  function handleLessonSaved(courseId, lesson) {
    updateCourseLessons(courseId, (lessons) => {
      const exists = lessons.some((item) => item.id === lesson.id);
      return exists
        ? lessons.map((item) => (item.id === lesson.id ? lesson : item))
        : [...lessons, lesson];
    });
    setEditingLesson(null);
    setExpandedCourseId(null);
    onLessonAdded?.();
  }

  async function handleDeleteCourse(course) {
    if (!window.confirm(t("confirm.deleteCourse"))) return;

    setActionError(null);
    try {
      await deleteCourse(course.id);
      setCourses((currentCourses) => currentCourses.filter((item) => item.id !== course.id));
      setActionSuccess(t("list.courseDeleted"));
    } catch (err) {
      setActionError(err.message || t("list.actionError"));
    }
  }

  async function handleDeleteLesson(course, lesson) {
    if (!window.confirm(t("confirm.deleteLesson"))) return;

    setActionError(null);
    try {
      await deleteLesson(course.id, lesson.id);
      updateCourseLessons(course.id, (lessons) => lessons.filter((item) => item.id !== lesson.id));
      setActionSuccess(t("list.lessonDeleted"));
    } catch (err) {
      setActionError(err.message || t("list.actionError"));
    }
  }

  return (
    <section className={styles.list} aria-label={t("list.heading")}>
      <FormMessage type="error" message={actionError} />
      <FormMessage type="success" message={actionSuccess} />
      {courses.map((course) => {
        const lessonCount = course.lessons?.length ?? 0;
        const category = OCCUPATION_KEYS.includes(course.category)
          ? tOccupations(course.category)
          : course.category;

        return (
          <article className={styles.card} key={course.id}>
            <div className={styles.cardHeader}>
              <h2>{course.title}</h2>
              <span className={styles.category}>{category}</span>
            </div>
            <p className={styles.description}>{course.description}</p>
            <p className={styles.lessonCount}>
              {lessonCount} {lessonCount === 1 ? t("list.lesson") : t("list.lessons")}
            </p>
            <div className={styles.actions}>
              <Button type="button" variant="secondary" onClick={() => onEditCourse?.(course)}>
                {t("list.edit")}
              </Button>
              <Button type="button" variant="secondary" onClick={() => handleDeleteCourse(course)}>
                {t("list.delete")}
              </Button>
            </div>
            {lessonCount > 0 && (
              <div className={styles.lessons}>
                <h3>{t("list.lessonHeading")}</h3>
                {course.lessons.map((lesson) => (
                  <div className={styles.lesson} key={lesson.id}>
                    <div className={styles.lessonDetails}>
                      <strong>{lesson.title}</strong>
                      <span>{lesson.youtubeUrl}</span>
                    </div>
                    <div className={styles.actions}>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setEditingLesson({ courseId: course.id, lesson })}
                      >
                        {t("list.edit")}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleDeleteLesson(course, lesson)}
                      >
                        {t("list.delete")}
                      </Button>
                    </div>
                    {editingLesson?.courseId === course.id && editingLesson.lesson.id === lesson.id && (
                      <LessonForm
                        key={lesson.id}
                        courseId={course.id}
                        initialLesson={lesson}
                        onSuccess={(updatedLesson) => handleLessonSaved(course.id, updatedLesson)}
                        onCancel={() => setEditingLesson(null)}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
            <Button
              type="button"
              onClick={() => setExpandedCourseId(
                expandedCourseId === course.id ? null : course.id,
              )}
            >
              {expandedCourseId === course.id
                ? t("list.hideLessonForm")
                : t("list.addLesson")}
            </Button>
            {expandedCourseId === course.id && (
              <LessonForm
                courseId={course.id}
                onSuccess={(lesson) => handleLessonSaved(course.id, lesson)}
              />
            )}
          </article>
        );
      })}
    </section>
  );
}
```

## 3. Hooks fetching courses and lessons on this page

`useCourseList` is the hook that fetches the course data. It calls `listCourses()` only; there is no page hook that fetches lessons independently. `useAdminCourses` is also used by the page, for authentication and redirect behavior.

### `frontend/src/features/AdminCourses/components/CourseList/hooks/useCourseList.js`

```js
"use client";

import { useEffect, useState } from "react";
import { listCourses } from "@/lib/courseApi";

export function useCourseList(refreshTrigger) {
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCurrent = true;

    async function loadCourses() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await listCourses();
        if (isCurrent) {
          setCourses(response?.data || []);
        }
      } catch (err) {
        if (isCurrent) {
          setError(err.message || null);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadCourses();

    return () => {
      isCurrent = false;
    };
  }, [refreshTrigger]);

  return { courses, setCourses, isLoading, error };
}
```

### `frontend/src/features/AdminCourses/hooks/useAdminCourses.js`

```js
"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";

export function useAdminCourses() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user?.role !== "ADMIN") {
      router.push("/dashboard");
    }
  }, [isLoading, router, user]);

  return { user, isLoading };
}
```

The API client used by both the fetching and the current student course-detail implementation is included here because it establishes the actual request behavior.

### `frontend/src/lib/courseApi.js`

```js
import { apiFetch } from "./api";

export function createCourse(payload) {
  return apiFetch("/api/courses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCourse(courseId, payload) {
  return apiFetch(`/api/courses/${courseId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteCourse(courseId) {
  return apiFetch(`/api/courses/${courseId}`, { method: "DELETE" });
}

export function listCourses() {
  return apiFetch("/api/courses", { method: "GET" });
}

export async function getCourse(courseId) {
  const response = await listCourses();
  const course = response?.data?.find(
    (item) => String(item.id) === String(courseId),
  );

  return { data: course || null };
}

export function createLesson(courseId, payload) {
  return apiFetch(`/api/courses/${courseId}/lessons`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateLesson(courseId, lessonId, payload) {
  return apiFetch(`/api/courses/${courseId}/lessons/${lessonId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteLesson(courseId, lessonId) {
  return apiFetch(`/api/courses/${courseId}/lessons/${lessonId}`, {
    method: "DELETE",
  });
}
```

## 4. Backend course and lesson API routes

`Backend/src/app.js` mounts `courseRoutes` at `/api/courses`.

### `Backend/src/app.js` (course-route mounting line)

```js
app.use("/api/courses", courseRoutes);
```

### `Backend/src/routes/course.routes.js`

```js
import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import {
	createCourse,
	createLesson,
	deleteCourse,
	deleteLesson,
	enrollInCourse,
	getEnrollmentStatus,
	listCourses,
	unenrollFromCourse,
	updateCourse,
	updateLesson,
} from "../controllers/course.controller.js";
import { createCoursePost, listCoursePosts } from "../controllers/community.controller.js";

const router = Router();

router.get("/", listCourses);
router.post("/", protect, restrictTo("ADMIN"), createCourse);
router.put("/:courseId", protect, restrictTo("ADMIN"), updateCourse);
router.delete("/:courseId", protect, restrictTo("ADMIN"), deleteCourse);
router.post("/:courseId/lessons", protect, restrictTo("ADMIN"), createLesson);
router.put(
	"/:courseId/lessons/:lessonId",
	protect,
	restrictTo("ADMIN"),
	updateLesson
);
router.delete(
	"/:courseId/lessons/:lessonId",
	protect,
	restrictTo("ADMIN"),
	deleteLesson
);
router.post("/:courseId/enroll", protect, enrollInCourse);
router.delete("/:courseId/enroll", protect, unenrollFromCourse);
router.get("/:courseId/enrollment-status", protect, getEnrollmentStatus);
router.get("/:courseId/posts", protect, listCoursePosts);
router.post("/:courseId/posts", protect, createCoursePost);

export default router;
```

Conclusion based on the route definitions: **there is no `GET /api/courses/:id` route.** The only course-list GET route is `GET /api/courses`. The existing frontend `getCourse(courseId)` calls that list route and uses `.find(...)` locally. The backend list controller includes lessons in each returned course:

### `Backend/src/controllers/course.controller.js` (the list query)

```js
export const listCourses = asyncHandler(async (req, res) => {
  const courses = await prisma.course.findMany({
    orderBy: { createdAt: "desc" },
    include: { lessons: true },
  });

  res.status(200).json({
    status: "success",
    data: courses,
  });
});
```

## 5. Create-course and create/edit-lesson forms currently used by the page

There are no modal components in this feature. `CourseForm` is rendered directly by `AdminCourses`; `LessonForm` is rendered inline within `CourseList`. Their state/mutation hooks are included as part of the forms’ current implementation.

### `frontend/src/features/AdminCourses/components/CourseForm/CourseForm.jsx`

```jsx
"use client";

import { useTranslations } from "next-intl";
import Button from "@/components/Button/Button";
import FormMessage from "@/components/FormMessage/FormMessage";
import Input from "@/components/Input/Input";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { OCCUPATION_KEYS } from "@/features/Auth/Register/data/register.data";
import styles from "./CourseForm.module.scss";
import { useCourseForm } from "./hooks/useCourseForm";

export default function CourseForm({ initialCourse, onSuccess, onCancel }) {
  const t = useTranslations("adminCourses");
  const tOccupations = useTranslations("occupations");
  const {
    form,
    error,
    success,
    isSubmitting,
    handleChange,
    handleCategoryChange,
    handleSubmit,
  } = useCourseForm(initialCourse, onSuccess);

  const occupationOptions = OCCUPATION_KEYS.map((key) => ({
    value: key,
    label: tOccupations(key),
  }));

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Input
        name="title"
        label={t("form.titleLabel")}
        type="text"
        placeholder={t("form.titlePlaceholder")}
        required
        value={form.title}
        onChange={handleChange}
      />

      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="description">
          {t("form.descriptionLabel")}
        </label>
        <textarea
          id="description"
          name="description"
          className={styles.textarea}
          placeholder={t("form.descriptionPlaceholder")}
          required
          value={form.description}
          onChange={handleChange}
        />
      </div>

      <SearchableSelect
        name="category"
        label={t("form.categoryLabel")}
        placeholder={t("form.categoryPlaceholder")}
        required
        value={form.category}
        onChange={handleCategoryChange}
        options={occupationOptions}
      />

      <FormMessage type="error" message={error} />
      <FormMessage
        type="success"
        message={success ? t(initialCourse ? "form.updateSuccess" : "form.success") : null}
      />

      <Button type="submit" isLoading={isSubmitting} fullWidth>
        {t(initialCourse ? "form.updateSubmitLabel" : "form.submitLabel")}
      </Button>
      {initialCourse && (
        <Button type="button" variant="secondary" onClick={onCancel} fullWidth>
          {t("form.cancelLabel")}
        </Button>
      )}
    </form>
  );
}
```

### `frontend/src/features/AdminCourses/components/CourseForm/hooks/useCourseForm.js`

```js
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createCourse, updateCourse } from "@/lib/courseApi";

const initialForm = {
  title: "",
  description: "",
  category: "",
};

export function useCourseForm(initialCourse, onSuccess) {
  const t = useTranslations("adminCourses");
  const [form, setForm] = useState(initialCourse || initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setSuccess(false);
  }

  function handleCategoryChange(value) {
    setForm((current) => ({ ...current, category: value }));
    setSuccess(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const response = initialCourse
        ? await updateCourse(initialCourse.id, form)
        : await createCourse(form);
      setForm(initialCourse || initialForm);
      setSuccess(true);
      onSuccess?.(response?.data);
    } catch (err) {
      setError(err.message || t("form.error"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    form,
    error,
    success,
    isSubmitting,
    handleChange,
    handleCategoryChange,
    handleSubmit,
  };
}
```

### `frontend/src/features/AdminCourses/components/LessonForm/LessonForm.jsx`

```jsx
"use client";

import { useTranslations } from "next-intl";
import Button from "@/components/Button/Button";
import FormMessage from "@/components/FormMessage/FormMessage";
import Input from "@/components/Input/Input";
import styles from "./LessonForm.module.scss";
import { useLessonForm } from "./hooks/useLessonForm";

export default function LessonForm({ courseId, initialLesson, onSuccess, onCancel }) {
  const t = useTranslations("adminCourses");
  const {
    form,
    error,
    success,
    isSubmitting,
    handleChange,
    handleSubmit,
  } = useLessonForm(courseId, initialLesson, onSuccess);

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Input
        name="title"
        label={t("lessonForm.titleLabel")}
        type="text"
        placeholder={t("lessonForm.titlePlaceholder")}
        required
        value={form.title}
        onChange={handleChange}
      />

      <Input
        name="order"
        label={t("lessonForm.orderLabel")}
        type="number"
        placeholder={t("lessonForm.orderPlaceholder")}
        required
        min="1"
        value={form.order}
        onChange={handleChange}
      />

      <Input
        name="youtubeUrl"
        label={t("lessonForm.youtubeUrlLabel")}
        type="text"
        placeholder={t("lessonForm.youtubeUrlPlaceholder")}
        required
        value={form.youtubeUrl}
        onChange={handleChange}
      />

      <FormMessage type="error" message={error} />
      <FormMessage
        type="success"
        message={success ? t(initialLesson ? "lessonForm.updateSuccess" : "lessonForm.success") : null}
      />

      <Button type="submit" isLoading={isSubmitting} fullWidth>
        {t(initialLesson ? "lessonForm.updateSubmitLabel" : "lessonForm.submitLabel")}
      </Button>
      {initialLesson && (
        <Button type="button" variant="secondary" onClick={onCancel} fullWidth>
          {t("lessonForm.cancelLabel")}
        </Button>
      )}
    </form>
  );
}
```

### `frontend/src/features/AdminCourses/components/LessonForm/hooks/useLessonForm.js`

```js
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createLesson, updateLesson } from "@/lib/courseApi";

const initialForm = {
  title: "",
  order: "",
  youtubeUrl: "",
};

export function useLessonForm(courseId, initialLesson, onSuccess) {
  const t = useTranslations("adminCourses");
  const [form, setForm] = useState(initialLesson || initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setSuccess(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const payload = { ...form, order: Number(form.order) };
      const response = initialLesson
        ? await updateLesson(courseId, initialLesson.id, payload)
        : await createLesson(courseId, payload);
      setForm(initialLesson || initialForm);
      setSuccess(true);
      onSuccess?.(response?.data);
    } catch (err) {
      setError(err.message || t("lessonForm.error"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    form,
    error,
    success,
    isSubmitting,
    handleChange,
    handleSubmit,
  };
}
```

## 6. Current routing folders below `frontend/src/app/[locale]/admin/`

```
frontend/src/app/[locale]/admin/
└── courses/
    └── page.js
```

There is no `[id]`, `[courseId]`, or other dynamic-route directory under the current admin folder.

## 7. Existing App Router dynamic-route pattern

This project uses Next.js App Router routing, not `react-router`, for the relevant course detail route. The existing student-facing dynamic route is `frontend/src/app/[locale]/courses/[courseId]/page.js`:

```js
import CourseDetail from "@/features/CourseDetail/CourseDetail";

export default async function CourseDetailPage({ params }) {
  const { courseId } = await params;

  return <CourseDetail courseId={courseId} />;
}
```

The folders currently below `frontend/src/app/[locale]/courses/` are:

```
frontend/src/app/[locale]/courses/
├── [courseId]/
│   ├── community/
│   └── page.js
└── page.js
```

This is a concrete existing `[courseId]` directory pattern, but it exists only in the student-facing courses section. No corresponding dynamic route currently exists below `frontend/src/app/[locale]/admin/`.
