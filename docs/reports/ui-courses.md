# UI polish — Courses list + Course detail (7 Dec 2026)

Design: Claude Design canvas "Sakhi Setu — Course Pages" (landing-v1 theme).

## Courses list (`features/Courses`)
- New header: Baloo heading with marigold highlight, lead, search box (with clear button).
- Category chips built from the categories that actually have courses (hidden if only one).
- "Continue where you left off" strip for SHG members (from `GET /api/users/me/enrollments`, new `hooks/useMyEnrollmentIds.js`, `data/courses.data.js`).
- 3-column card grid (1 column under 860px): YouTube thumbnail of the first lesson, category tag, "For your work" badge when `course.category === user.occupation`, lesson count, "Enrolled" mark.
- Occupation-based sorting in `useCourses` unchanged.

## Course detail (`features/CourseDetail`)
- Player (YouTube iframe) + title + chips; lessons list on the right (stacks under 860px).
- Tabs: This lesson (`Lesson.content`, Next lesson button) / About (CourseDescription) / Community (link to community page) / Ask AI (existing DoubtBot). Community and AI show a join prompt if not enrolled.
- Enroll / unenroll, admin and buyer notices moved into the lessons card header. StartSellingCta and SkillProducts kept below.

## Not done
- No lesson progress (% bar, "mark as done") — needs a new `LessonProgress` model + API.
- DoubtBot, CourseDescription, SkillProducts, StartSellingCta still use their older styles.

## i18n
- `courses.list.*` added; new keys in `courses.detail.*` (hi + en).

## Lint
`eslint src/features/Courses src/features/CourseDetail` → clean.
