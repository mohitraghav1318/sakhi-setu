# Admin course detail page verification

Implemented a separate dynamic App Router page at `/[locale]/admin/courses/[courseId]`, backed by the new `AdminCourseDetail` feature and direct `GET /api/courses/:courseId` client helper. Existing `AdminCourses.jsx`, `CourseList.jsx`, and list-page files were not changed.

The feature reuses the existing admin guard, `CourseForm`, `LessonForm`, and lesson-delete API behavior. English and Hindi `adminCourses.detail` translation keys were added for the page-specific text.

## Live browser checks

The checks below were performed in a local Chrome session against the running application, signed in as the configured admin user.

1. **PASS** — Navigated to `/en/admin/courses/9`; the page showed the `CRAFT CLASSES` title, its description, and all three existing lessons (`lesson no 1`, `lesson no 2`, and `lesson no 3`).
2. **PASS** — Navigated to `/en/admin/courses/999999999`; the page rendered the clean `Course not found.` message with no blank page or crash.
3. **PASS** — Clicked **Add lesson**, submitted a real YouTube-backed test lesson, and observed the new lesson appear in the list without a page refresh.
4. **PASS** — Edited the test lesson title and saved it; the page displayed the updated title immediately.
5. **PASS** — Deleted the same test lesson and confirmed it was absent when the detail page was rechecked after the delete completed.
6. **PASS** — Navigated to `/hi/admin/courses/9`; the page rendered Hindi UI text (including `पाठ्यक्रमों पर वापस जाएँ` and `पाठ जोड़ें`) and no `MISSING_MESSAGE` text appeared.

Build verification also passed with `npm run build` in `frontend`; its route output includes `/[locale]/admin/courses/[courseId]` as a dynamic route.

Conventional commit message:

```
feat(admin-courses): add course detail management page
```
