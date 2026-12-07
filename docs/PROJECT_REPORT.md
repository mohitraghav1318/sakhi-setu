# PROJECT REPORT

## Rural Women Helper
### A Bilingual Skill-Learning and Community Platform for Rural Self-Help Group (SHG) Members

**Mini Project – B.Tech, 5th Semester**
**Submitted by:** Mohit Raghav
**Technology stack:** Next.js 16 · React 19 · Express 5 · PostgreSQL · Prisma 7 · Google Gemini API

---

## Table of Contents

1. Abstract
2. Introduction
3. Problem Statement
4. Objectives
5. Scope of the Project
6. Literature / Existing System Review
7. Proposed System
8. System Requirements
9. System Architecture and Design
10. Database Design
11. Module Description
12. API Specification
13. Security Design
14. Artificial Intelligence Features
15. Internationalization (Hindi / English)
16. Testing
17. Project Structure
18. Setup and Deployment
19. Limitations
20. Future Scope
21. Conclusion
22. References

---

## 1. Abstract

Rural Women Helper is a full-stack web application that gives women in rural Self-Help Groups (SHGs) access to free, occupation-specific vocational learning. Members register with their SHG, location and occupation (for example dairy farming, tailoring, beekeeping or pickle making), then browse and enrol in video-based courses curated by an administrator. Each course has its own discussion board where enrolled learners post questions and reply to one another.

The platform is Hindi-first, with an English option, because its target users are more comfortable in their local language. Two AI features are built on the Google Gemini API:

- **For administrators:** an AI Course Assistant that drafts a complete course outline (title, bilingual description, objectives, lessons, takeaways and a quiz) from a short topic.
- **For learners:** a "Doubt Bot" that answers questions in simple Hindi or English, grounded in the notes the administrator uploaded for that course.

The backend is a REST API built with Express and Prisma over PostgreSQL. It uses httpOnly-cookie JWT authentication, role-based access control, rate limiting and input validation. The frontend is a Next.js App Router application with locale-based routing.

---

## 2. Introduction

Self-Help Groups are a major route to financial independence for rural women in India. Members run small enterprises such as dairy, poultry, tailoring, handicrafts and food processing. Many lack access to structured training in these trades. Existing e-learning platforms are mostly English-first, generic, and built for urban users with fast connections and formal education.

Rural Women Helper tackles this by combining three things in one place:

1. **Occupation-aligned courses.** Each course is tagged with one of 18 rural occupations, so members find content relevant to their work.
2. **Hindi-first interface.** The default language is Hindi, and every screen is translated.
3. **Peer and AI support.** A per-course community board and an AI tutor give learners help when no instructor is available.

---

## 3. Problem Statement

Rural women entrepreneurs face the following problems:

- No single, trusted source of practical training for their specific occupation.
- Language barriers: most online learning content and interfaces are in English.
- No instructor available to resolve doubts while learning.
- Low digital confidence, which needs a simple interface and short, plain-language answers.
- Administrators or trainers find it time-consuming to design a course structure from scratch.

**The project aims to build a web platform that delivers occupation-specific video courses in Hindi and English, with community discussion and AI-powered doubt resolution, managed through a simple admin panel.**

---

## 4. Objectives

1. Provide secure registration and login for SHG members, with profile data (SHG name, district, state, occupation).
2. Let an administrator create and manage courses and ordered YouTube-based lessons.
3. Let members discover courses, enrol and un-enrol, and track enrolled courses on a dashboard.
4. Provide a per-course community board with posts and comments, visible to enrolled members.
5. Provide an AI assistant that helps administrators draft course outlines.
6. Provide an AI doubt bot that answers learner questions from course notes in simple language.
7. Support Hindi (default) and English across the whole interface.
8. Apply sound security practice: hashed passwords, httpOnly cookies, rate limiting, validation and role checks.

---

## 5. Scope of the Project

**In scope**

- User registration, login, logout, password reset by email, profile editing.
- Roles: `SHG_MEMBER` (default) and `ADMIN` (exactly one admin, enforced in the database).
- Course, lesson and enrollment management.
- Community posts and comments per course.
- AI course-outline generation (admin only).
- AI doubt bot with short-term conversation history (enrolled learners).
- Lesson notes upload (PDF / DOCX / TXT) with text extraction (admin only).
- Bilingual UI (Hindi / English).

**Out of scope (current version)**

- Native mobile app, offline mode, payments or certificates.
- Video hosting. Videos are embedded from YouTube and are not stored on the server.
- Transcript-based AI grounding. The bot uses admin-supplied notes only.

---

## 6. Literature / Existing System Review

| Existing system | Strengths | Gaps relative to this project |
|---|---|---|
| General MOOCs (Coursera, Udemy) | Large catalogue | English-first, paid or long-form, not tuned for rural trades |
| YouTube | Huge free video library | No structure, no enrolment, no community, no tutoring |
| Government skill portals | Official, broad coverage | Often complex navigation, limited interactivity |
| WhatsApp groups | Familiar to users | Unstructured, no course progression, no AI help |

Rural Women Helper fills the gap with a lightweight, structured, bilingual platform designed around SHG members' occupations.

---

## 7. Proposed System

The system has two user roles:

**SHG Member (learner)**
- Registers with name, email, password, SHG name, state, district and occupation.
- Browses courses (filterable by occupation category) and enrols.
- Watches lessons, posts and comments in the course community, and asks the Doubt Bot questions.
- Edits their profile and views enrolled courses on a dashboard.

**Administrator**
- Creates, edits and deletes courses and lessons.
- Uploads lesson notes (PDF / DOCX / TXT) to ground the Doubt Bot.
- Uses the AI Course Assistant to draft a course outline.
- Views platform statistics.

---

## 8. System Requirements

### 8.1 Software requirements

| Component | Requirement |
|---|---|
| Runtime | Node.js (ES modules) |
| Database | PostgreSQL |
| Package manager | npm |
| Browser | Any modern browser |
| External services | Google Gemini API key (AI features); SMTP account (password-reset email) |

### 8.2 Hardware requirements (development)

- Processor: dual-core or better
- RAM: 4 GB minimum (8 GB recommended)
- Storage: 2 GB free
- Internet connection (YouTube embeds, Gemini API, database)

### 8.3 Functional requirements

- FR1: Users can register, log in, log out and reset a forgotten password.
- FR2: Users can update their profile.
- FR3: Anyone can list and view courses; learners must log in to enrol.
- FR4: Admin can create, update and delete courses and lessons.
- FR5: Enrolled learners can post and comment in the course community.
- FR6: Admin can generate an AI course outline.
- FR7: Admin can upload a document and extract text as lesson notes.
- FR8: Enrolled learners can ask the Doubt Bot questions with conversation context.
- FR9: The UI is available in Hindi and English.

### 8.4 Non-functional requirements

- **Security:** hashed passwords, httpOnly cookies, rate limits, role-based access.
- **Usability:** simple language, Hindi default, responsive layout.
- **Reliability:** consistent error format, AI timeout and a single retry, an AI kill switch.
- **Maintainability:** layered backend (routes → controllers → services → database), feature-based frontend.
- **Cost control:** bounded AI prompts and per-user rate limits.

---

## 9. System Architecture and Design

### 9.1 High-level architecture

```
┌───────────────────────────┐          HTTPS / JSON (cookie)         ┌──────────────────────────────┐
│   Browser (Next.js 16)    │  ───────────────────────────────────►  │   Express 5 REST API         │
│   React 19, next-intl     │  ◄───────────────────────────────────  │   /api/*                     │
│   SCSS modules            │                                        │                              │
└───────────────────────────┘                                        │  routes → controllers →      │
                                                                     │  services → Prisma           │
                                                                     └──────┬─────────────┬─────────┘
                                                                            │             │
                                                              ┌─────────────▼───┐   ┌─────▼────────────┐
                                                              │  PostgreSQL     │   │ Google Gemini API │
                                                              │  (via Prisma 7) │   │ (outline + tutor) │
                                                              └─────────────────┘   └──────────────────┘
                                                                            │
                                                                     ┌──────▼──────┐
                                                                     │ SMTP (email)│
                                                                     └─────────────┘
```

### 9.2 Backend layering

Every request flows through the same pipeline:

1. **Routes** (`src/routes`) map URLs to handlers and attach middleware (`protect`, `restrictTo`, rate limiters).
2. **Controllers** (`src/controllers`) validate input, call services and shape the response.
3. **Services** (`src/services`) hold business logic (authentication, enrolment, AI calls, doubt-bot context building).
4. **Prisma client** (`src/config/db.js`) talks to PostgreSQL.

Responses use one consistent envelope:

- Success: `{ "success": true, "data": ... }`
- Failure: `{ "success": false, "message": "...", "errors": [...] }`

Errors are raised as `ApiError` inside an `asyncHandler` wrapper and converted by a central `errorHandler`.

### 9.3 Frontend structure

The frontend uses the Next.js App Router with a `[locale]` segment (`/hi/...`, `/en/...`). Each feature (Auth, Home, Courses, CourseDetail, Dashboard, Community, AdminCourses and others) is self-contained, with its own component, styles, data file and hooks. Shared UI (Button, Card, Input, Navbar, SearchableSelect, LanguageSwitcher and others) lives in `src/components`. All HTTP calls go through one helper (`src/lib/api.js`) that sends credentials (cookies) with every request, and `AuthContext` holds the logged-in user.

### 9.4 Main workflows

**Registration and login**
1. User submits the registration form → API validates it, hashes the password with bcrypt and stores the user as `SHG_MEMBER`.
2. On login, the API verifies credentials and issues a JWT in an httpOnly cookie.
3. The `protect` middleware reads the cookie on every protected request, verifies the JWT and loads the user.

**Doubt Bot**
1. Learner (enrolled, or admin) sends a question with recent chat history.
2. The API validates and trims the history (user/assistant roles only, length-capped).
3. It scores the course's lesson notes against the question by keyword overlap and picks the best excerpts.
4. It builds a bounded course context and tutor prompt, then calls Gemini.
5. The answer is returned in the learner's language.

**AI course outline (admin)**
1. Admin enters a topic and language.
2. The API asks Gemini for a structured JSON outline (schema-constrained).
3. The output is sanitized and clipped to size limits before being returned.
4. The frontend converts the outline into a course draft the admin can edit and save.

---

## 10. Database Design

Database: **PostgreSQL**, accessed through **Prisma ORM 7** with the `pg` driver adapter. Schema changes are tracked in six migrations.

### 10.1 Entities

| Table | Purpose | Key fields |
|---|---|---|
| **User** | Learners and the admin | id, name, email (unique), password (hash), role, shgName, district, state, occupation, points, resetTokenHash, resetTokenExpiry, tokenVersion |
| **Course** | A training course | id, title, description, category (Occupation), createdBy → User |
| **Lesson** | A video lesson inside a course | id, courseId, title, order, youtubeUrl, videoId, thumbnailUrl, content (notes) |
| **Enrollment** | Links a user to a course | id, userId, courseId; unique (userId, courseId) |
| **Post** | A community post in a course | id, courseId, authorId, content |
| **Comment** | A reply on a post | id, postId, authorId, content |

### 10.2 Enumerations

- **Role:** `ADMIN`, `SHG_MEMBER`
- **Occupation (18 values):** Agriculture, Dairy Farming, Poultry Farming, Goat/Sheep Rearing, Tailoring & Embroidery, Handicrafts, Weaving, Basket Making, Pottery, Papad & Pickle Making, Food Processing & Catering, Beekeeping, Mushroom Cultivation, Sericulture, Beauty Parlor, Retail Shop, Teaching/Tutoring, Anganwadi/ASHA Worker.

### 10.3 Relationships

```
User 1 ──── * Course        (admin creates courses)
User 1 ──── * Enrollment *  ──── 1 Course
Course 1 ── * Lesson        (cascade delete)
Course 1 ── * Post          (cascade delete)
User 1 ──── * Post
Post 1 ──── * Comment       (cascade delete)
User 1 ──── * Comment
```

### 10.4 Integrity rules

- Email is unique.
- A user cannot enrol in the same course twice (composite unique key).
- Deleting a course cascades to its lessons, enrolments and posts. Deleting a post cascades to its comments.
- A partial unique index in the database allows **exactly one** `ADMIN`.

---

## 11. Module Description

### 11.1 Authentication and account module
- Registration with full SHG profile; password hashed with bcrypt (12 salt rounds).
- Login, logout, "current user" endpoint.
- Forgot / reset password: a random token is generated, only its **hash** is stored, and it expires after 30 minutes. The reset link is sent by email (Nodemailer).
- Profile update (`PATCH /api/users/me`) and list of the user's enrolments.

### 11.2 Course management module (admin)
- Create, update and delete courses with an occupation category.
- Add, edit and delete ordered lessons. Each lesson takes a YouTube URL; the video ID and thumbnail are derived from it.
- Admin statistics endpoint for dashboard counts.

### 11.3 Learning module (member)
- Public course catalogue and course detail page with lessons.
- Enroll / un-enroll and enrolment-status check.
- Dashboard with profile card, edit-profile form (including interest/occupation selector) and enrolled courses.

### 11.4 Community module
- Per-course posts and comments, available to enrolled members (and the admin).
- Authors can delete their own content; moderation rules are enforced in the controller.
- A global community page and a course-specific community page.

### 11.5 AI Course Assistant (admin)
- Generates a bilingual course outline from a topic (see Section 14).
- Output is converted into form data via `outlineToCourse`, which has unit tests.

### 11.6 Lesson notes upload module (admin)
- Accepts PDF, DOCX or TXT (maximum 5 MB, one file).
- Files are processed **in memory only** (never saved to disk).
- Text is extracted using `pdf-parse` and `mammoth`, then limited to 5,000 characters to fit the Doubt Bot's budget.
- Handles password-protected and corrupt PDFs with clear errors.

### 11.7 Doubt Bot module (learner)
- Chat widget on the course page with short-term memory (last six question-answer pairs, held on the client and re-validated on the server).
- Answers use course notes as the preferred reference and may also draw on general knowledge for closely related questions.

### 11.8 Internationalization module
- Hindi (default) and English, language switcher in the navbar (see Section 15).

---

## 12. API Specification

Base path: `/api`. Auth = valid login cookie. Admin = role `ADMIN`.

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/register` | Public (rate-limited) | Create account |
| POST | `/login` | Public (rate-limited) | Log in, set cookie |
| GET | `/me` | Auth | Current user |
| POST | `/logout` | Auth | Clear cookie |
| POST | `/forgot-password` | Public (strict limit) | Email reset link |
| POST | `/reset-password` | Public (rate-limited) | Set new password |

### Users and interests
| Method | Endpoint | Access | Description |
|---|---|---|---|
| PATCH | `/api/users/me` | Auth | Update own profile |
| GET | `/api/users/me/enrollments` | Auth | List own enrolments |
| GET | `/api/interests` | Public | List occupations |

### Courses (`/api/courses`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Public | List courses |
| GET | `/:courseId` | Public | Course with lessons |
| POST | `/` | Admin | Create course |
| PUT | `/:courseId` | Admin | Update course |
| DELETE | `/:courseId` | Admin | Delete course |
| GET | `/admin/stats` | Admin | Platform statistics |
| POST | `/:courseId/lessons` | Admin | Add lesson |
| PUT | `/:courseId/lessons/:lessonId` | Admin | Update lesson |
| DELETE | `/:courseId/lessons/:lessonId` | Admin | Delete lesson |
| POST | `/:courseId/lessons/notes/extract` | Admin (rate-limited) | Extract text from uploaded file |
| POST | `/:courseId/enroll` | Auth | Enroll |
| DELETE | `/:courseId/enroll` | Auth | Un-enroll |
| GET | `/:courseId/enrollment-status` | Auth | Check enrolment |
| POST | `/:courseId/ask` | Auth, enrolled (rate-limited) | Ask the Doubt Bot |

### Community
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET / POST | `/api/courses/:courseId/posts` | Auth, enrolled | List / create posts |
| DELETE | `/api/posts/:postId` | Auth | Delete post |
| GET / POST | `/api/posts/:postId/comments` | Auth | List / add comments |
| DELETE | `/api/comments/:commentId` | Auth | Delete comment |

### AI (admin)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/admin/ai/course-outline` | Admin (10 per hour) | Generate course outline |

---

## 13. Security Design

| Concern | Measure |
|---|---|
| Password storage | bcrypt hashing with 12 salt rounds; plain text never stored |
| Session | JWT in an **httpOnly** cookie (not readable by JavaScript); `secure` and `sameSite=none` in production; 7-day expiry |
| Authorization | `protect` verifies the token and loads the user on each request; `restrictTo("ADMIN")` guards admin routes; enrolment checks guard community and Doubt Bot |
| Brute force | `express-rate-limit`: 10 auth attempts / 15 min; 3 reset requests / 15 min |
| AI abuse and cost | AI outline 10/hour; Doubt Bot 20/hour; notes upload 20/hour |
| Password reset | Random token; only a hash is stored; 30-minute expiry |
| Input validation | Validation in controllers and utilities, with `zod` available; history, file type and size limits |
| File upload | Whitelist of extensions and MIME types, 5 MB cap, in-memory only |
| Prompt injection | Notes and chat history are labelled as untrusted material, never as instructions; only `user` / `assistant` roles are accepted from clients |
| AI output | Model output is validated against a schema and clipped before use |
| CORS | Restricted to `CLIENT_URL` with credentials |
| Single admin | Database-level partial unique index permits exactly one ADMIN |
| AI kill switch | `AI_ENABLED=false` disables AI features without a redeploy |
| Privacy | No personal data (name, email, SHG) is placed in AI prompts |

---

## 14. Artificial Intelligence Features

Both features use the **Google Gemini** API through the `@google/genai` SDK, wrapped in one shared service (`aiCourse.service.js`). Model, timeout and an on/off switch are configurable through environment variables. Calls use a 30-second default timeout and one retry on temporary failures (HTTP 429 / 503).

### 14.1 AI Course Assistant (admin)
- **Input:** topic and target language.
- **Output (structured JSON):** title, English and Hindi descriptions, learning objectives, lessons (title and summary), key takeaways and a multiple-choice quiz.
- **Safeguards:** a response schema forces the format; every field is trimmed and length-limited; an invalid result returns a clear error rather than bad data.

### 14.2 Doubt Bot (learner)
The bot is a lightweight retrieval-augmented generation (RAG) pipeline:

1. **Retrieval:** the question is tokenized (English stop-words removed; Hindi tokens kept). Each lesson's notes are scored by keyword overlap, with title matches weighted 3× more than body matches.
2. **Context building:** up to 3 excerpts (900 characters each) plus the course title, category, overview and lesson titles, capped at 2,500 characters.
3. **History:** the last 6 question-answer pairs, validated and bounded (500 characters per message, 6,000 in total).
4. **Prompt:** a tutor persona for rural women, instructed to use short, simple sentences in Hindi (Devanagari) or simple English, with concrete practical examples.
5. **Answer:** capped at 1,200 characters.

**Grounding source:** the notes saved in `Lesson.content`, supplied manually or uploaded by the admin as a document (maximum 5,000 characters per lesson). It does **not** use YouTube transcripts.

---

## 15. Internationalization (Hindi / English)

- Library: **next-intl**. Locales: `hi` (default) and `en`.
- URL pattern: `/hi/courses`, `/en/courses`. Middleware negotiates the locale.
- Messages are split into namespaces (common, home, login, register, dashboard, courses, community, adminCourses, occupations, states), each present in both languages.
- Occupations and Indian states are translated so dropdowns appear in the user's language.
- Locale-aware `Link` and `useRouter` keep the chosen language while navigating.

---

## 16. Testing

Tests use Node's built-in test runner (`node --test`).

| Area | File | What is verified |
|---|---|---|
| Doubt Bot service | `Backend/src/services/doubtBot.test.js` | History sanitization (valid turns, rejects `system`/`developer` roles, truncation, malformed entries, trimming within budget); course-context building (title, category, lessons, empty course, size limit); lesson ranking; tutor-prompt construction and untrusted-content framing |
| Outline conversion | `frontend/.../outlineToCourse.test.js` | AI outline → course form data |
| Description parser | `frontend/.../parseDescription.test.js` | Course description formatting |

Additional checks: `npx tsc --noEmit` passes for the frontend. ESLint reports four known `react-hooks/set-state-in-effect` warnings in `Navbar`, `SearchableSelect`, `AuthContext` and `useScrollReveal`, which predate the current work.

Manual testing covered registration, login, enrolment, community posting, admin course creation, notes upload and Doubt Bot conversations.

---

## 17. Project Structure

```
Rular-Women-Helper/
├── Backend/
│   ├── prisma/                 # schema.prisma + 6 migrations
│   ├── prisma.config.ts        # Prisma 7 datasource config
│   ├── scripts/                # promoteToAdmin, resetAdminPassword, addDoubtDemoContent
│   └── src/
│       ├── server.js, app.js
│       ├── config/db.js
│       ├── routes/             # auth, user, interest, course, community, ai
│       ├── controllers/        # auth, user, interest, course, community, ai, doubt, notes
│       ├── services/           # auth, user, enrollment, interest, aiCourse, doubtBot (+test)
│       ├── middleware/         # auth (protect/restrictTo), rateLimiter, errorHandler
│       └── utils/              # ApiError, asyncHandler, jwt, token, mailer, youtube, validators, cookieOptions
└── frontend/
    └── src/
        ├── app/[locale]/       # pages: home, login, register, courses, dashboard, community, admin, password reset
        ├── features/           # Auth, Home, Courses, CourseDetail (DoubtBot), Dashboard, Community, AdminCourses (AI assistant, lesson form, notes upload)
        ├── components/         # Button, Card, Input, Navbar, SearchableSelect, LanguageSwitcher, ...
        ├── context/            # AuthContext
        ├── lib/                # api.js, authApi, courseApi, courseAiApi, userApi, interestApi
        ├── i18n/               # routing, request, navigation
        └── messages/{hi,en}/   # translation files
```

**Approximate size:** about 2,000 lines of backend controller/service code, 6 database models and 6 migrations, around 30 REST endpoints, and 10 frontend feature areas. The repository holds about 75 commits, from 14 August 2026 onward.

---

## 18. Setup and Deployment

### 18.1 Backend
```bash
cd Backend
npm install
# create .env (see below)
npx prisma migrate dev
npx prisma generate
npm run dev            # starts on port 5000
```

`.env` variables:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (required) |
| `JWT_SECRET` | JWT signing secret (required) |
| `CLIENT_URL` | Allowed CORS origin (default `http://localhost:3000`) |
| `PORT` | API port (default 5000) |
| `JWT_EXPIRES_IN` | Token lifetime (default 7d) |
| `FRONTEND_URL` | Base URL for password-reset links |
| `SMTP_EMAIL`, `SMTP_APP_PASSWORD` | Email sending |
| `GEMINI_API_KEY`, `AI_MODEL`, `AI_ENABLED`, `AI_TIMEOUT_MS` | AI configuration |

Create the administrator: register a normal account, then run `node scripts/promoteToAdmin.js <email>`.

### 18.2 Frontend
```bash
cd frontend
npm install
# .env: NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev            # http://localhost:3000  (redirects to /hi)
npm run build && npm start   # production
```

### 18.3 Run tests
```bash
cd Backend  && node --test "src/**/*.test.js"
cd frontend && node --test "src/**/*.test.js"
```

---

## 19. Limitations

- Only one administrator is allowed (a deliberate database constraint).
- Doubt Bot retrieval is keyword-based, not semantic, so synonyms and spelling variants may be missed.
- Bot knowledge is limited to 5,000 characters of notes per lesson; transcripts are not used.
- Conversation history is not stored on the server.
- Lessons depend on YouTube availability.
- The `points` field exists on the user model but no points or gamification logic is implemented yet.
- Password reset relies on a working SMTP configuration.
- No video progress tracking, certificates or quizzes stored in the database. The AI-generated quiz is part of the draft outline only.

---

## 20. Future Scope

1. **Gamification:** award points for lessons, posts and course completion (the `points` field is already in place), with leaderboards for SHGs.
2. **Progress tracking and certificates** for completed courses.
3. **Voice input and output** (speech-to-text and text-to-speech) for low-literacy users.
4. **Semantic search** using embeddings for better Doubt Bot retrieval, and video transcript support.
5. **More regional languages** (Marathi, Bengali, Tamil, Telugu, Punjabi).
6. **Progressive Web App** with offline access and low-bandwidth mode.
7. **Marketplace** for SHG products and microfinance information.
8. **Multiple trainers/admins** with per-course ownership.
9. **WhatsApp or SMS notifications** for new lessons and replies.
10. **Analytics dashboard** for course engagement and drop-off.

---

## 21. Conclusion

Rural Women Helper delivers a working, secure, bilingual learning platform tailored to rural SHG members. It combines structured occupation-specific courses, community discussion and two carefully bounded AI features: an outline generator that cuts the administrator's effort, and a Hindi-capable tutor that gives learners help at any hour. The layered backend, consistent API contract, role-based access, rate limiting, input validation and an AI kill switch make the system safe to operate. The feature-based frontend and namespaced translations make it straightforward to extend. The project demonstrates practical full-stack development, database design, authentication, third-party AI integration and internationalization, applied to a real social need.

---

## 22. References

1. Express.js documentation – https://expressjs.com
2. Next.js documentation – https://nextjs.org/docs
3. React documentation – https://react.dev
4. Prisma ORM documentation – https://www.prisma.io/docs
5. PostgreSQL documentation – https://www.postgresql.org/docs
6. next-intl documentation – https://next-intl.dev
7. Google Gemini API documentation – https://ai.google.dev/gemini-api/docs
8. JSON Web Tokens (RFC 7519) – https://datatracker.ietf.org/doc/html/rfc7519
9. OWASP Cheat Sheet Series (Authentication, Password Storage) – https://cheatsheetseries.owasp.org
10. Ministry of Rural Development, National Rural Livelihoods Mission (DAY-NRLM) – https://nrlm.gov.in
