# AI Integration — Read-Only Audit & Plan

> Project: **Rural Women Helper** (college mini-project, 5th sem)
> Audit scope: read-only analysis of `Backend/` and `frontend/` as of Oct 2026.
> No code was modified during this audit.

---

## 1. What the app is today (audit summary)

**Purpose:** A platform for rural women in Self-Help Groups (SHGs) to learn skills via
video courses and discuss them in a community, keyed to their occupation.

### Backend (`Backend/` — Express 5 + Prisma 7 + PostgreSQL)

| Layer | Files | Notes |
|---|---|---|
| Entry | `src/app.js`, `src/server.js` | JSON + cookie parsing, CORS scoped to `CLIENT_URL`, error handler last |
| Auth | `src/middleware/auth.middleware.js` | Cookie-based JWT (`protect`, `restrictTo`), user loaded per request |
| Rate limiting | `src/middleware/rateLimiter.js` | `authLimiter` (10/15min), `forgotPasswordLimiter` (3/15min) — reusable pattern for AI endpoints |
| Validation | `zod` + `src/utils/validators.js` | Already a dependency |
| Email | `nodemailer` in `src/utils/mailer.js` | Password reset flow |
| YouTube | `src/utils/youtube.js` | Parses video IDs + fetches oEmbed title/thumbnail only |

### Data model (`Backend/prisma/schema.prisma`)

```
User (role: ADMIN | SHG_MEMBER, occupation: 18 rural trades, points, district/state)
 └── Course (title, description, category: Occupation, createdBy admin)
      ├── Lesson (order, youtubeUrl, videoId, thumbnailUrl)  ← content is YouTube-only
      ├── Enrollment (unique per user+course)
      └── Post ── Comment   ← community discussion, gated by enrollment
```

### Frontend (`frontend/` — Next.js 16, App Router)

- `src/app/[locale]/…` routes: `dashboard`, `courses`, `courses/[courseId]` (+ `community`), `admin/courses`, auth pages.
- **`next-intl` with `en` + `hi` locales** (`src/messages/{en,hi}`, `src/i18n/routing.js`) — Hindi support already exists.
- API clients in `src/lib/{authApi,courseApi,interestApi,userApi}.js`.

### Audit findings relevant to AI work

1. **`src/app.js:23-29` mounts `/api/auth`, `/api/users`, `/api/interests` twice** (copy-paste). Harmless but should be cleaned before adding more routers.
2. **Lessons store only a YouTube `videoId`** — there is *no transcript/description text*. Any "ask about the lesson" feature has nothing to ground on unless transcripts are fetched and stored.
3. **No `Lesson`-level metadata beyond title** (no duration, language, difficulty).
4. **No tests, no request-id logging, no streaming response support** — streaming (SSE) will need a small addition for AI chat UX.
5. **Secrets hygiene is good:** `.env` and `cookies.txt` are gitignored and untracked. Note: root `.gitignore` contains `docs/`, so this report itself is untracked (remove that line if you want docs in git).
6. **Community content is raw user text** (`Post.content`, `Comment.content`) with no moderation layer — AI moderation is a natural add-on.
7. **`points` on `User` is a built-in hook** — AI feature usage can be metered against it (natural cost control).

### AI-readiness verdict

The stack is a good fit: clean MVC-ish layering (routes → controllers → services → Prisma),
middleware composition for auth/rate-limits, i18n ready, occupation-tagged content.
The main gaps are **(a)** no grounding text for lessons, **(b)** no streaming, **(c)** no AI service layer.

---

## 2. Where AI adds real value (ranked for *this* app)

### A. Course-scoped Doubt Bot (highest impact) — "Ask about this course"

A rural member watches a YouTube lesson, gets stuck, and asks in Hindi/English.
The bot answers **only from that course's lessons + community posts**, in simple language.

- **Grounding source:** new `Lesson.transcript` column (fetch transcripts at lesson-create time),
  plus course title/description, plus top community posts/comments for the course.
- **Access control:** reuse the `requireCourseAccess` pattern from
  `src/controllers/community.controller.js:14` — only enrolled members (or ADMIN) may use it.
- **New endpoints:**
  - `POST /api/courses/:courseId/ask` — stateless Q&A
  - `GET/POST /api/courses/:courseId/ai-chat` — persisted conversation (`AiConversation`/`AiMessage` models)
- **Why it matters here:** courses are video-only; rural users often can't rewatch or search
  transcripts. This is the killer feature for the project's domain.

### B. Admin AI Course Assistant — content generation

Admins already author `Course` + `Lesson` records manually. AI can:
- Generate a **course outline** (lesson titles + objectives) for any of the 18 `Occupation` values.
- Draft **course description** in Hindi + English (feeding both `messages/hi` and `messages/en`).
- Generate **short quizzes / key takeaways** per lesson (new `Lesson.summary`, `Lesson.quiz` JSONB — optional).
- Suggest **related YouTube links** (human must verify — never auto-publish).

- **Endpoint:** `POST /api/admin/ai/course-outline` wrapped in `protect + restrictTo("ADMIN")`
  (pattern exists in `src/middleware/auth.middleware.js:33`).
- Cheap to build, demo-friendly, zero risk to end users → **ideal phase-1 deliverable.**

### C. Multilingual + voice interface (the "rural" differentiator)

- `next-intl` already ships `hi`. AI can **auto-translate admin content** (course titles,
  descriptions, lesson titles) so a single admin action populates both locales.
- **Voice input** via browser Web Speech API (free, works on Android Chrome) → text → Doubt Bot.
  **Voice output** via TTS (Gemini/OpenAI TTS or browser SpeechSynthesis) for low-literacy users.
- Prompt the model for **simple, spoken-style Hindi** (short sentences, no jargon) — important
  for the target audience.

### D. Smart course recommendations

`User.occupation` + `interests` + `enrollments` exist. Two options:
- **Zero-cost heuristic (recommended for a mini-project):** rule-based
  ("women in `PAPAD_PICKLE_MAKING` also took `FOOD_PROCESSING_CATERING` courses").
- **Embedding-based:** embed course descriptions + a profile string
  ("occupation: dairy farming; interests: X, Y"); cosine similarity. With this dataset size,
  an in-memory array is fine — **no pgvector needed**.

### E. Community moderation + weekly digest

- **Pre-moderation hook** on `createCoursePost` / `createPostComment`
  (`src/controllers/community.controller.js:79,154`): pass content to a cheap LLM classifier
  (hate/scam/phone-number harvesting) → flag or auto-reject with a friendly message.
  Critical for a women's community platform.
- **Digest:** AI summary of the week's top posts per course for the admin dashboard.

### F. Natural-language search

"main achaar banati hoon" → matches `PAPAD_PICKLE_MAKING` courses. Embed course
title+description+category once at write time; small in-memory vector search is enough.

---

## 3. Recommended architecture (concrete, matches existing conventions)

### Provider choice

**Google Gemini** (`@google/genai`) is the best fit for this project:
free tier generous enough for a demo, strong Hindi understanding, and no card needed to start.
OpenAI `gpt-4o-mini` is the fallback. Keep the client behind a thin adapter so it's swappable.

### New backend files (follow existing naming)

```
Backend/src/services/ai/
  gemini.js            # client init (GEMINI_API_KEY, model from env), call helper
  transcript.js        # fetch YouTube transcript → Lesson.transcript
  courseAssistant.js   # outline / description / quiz generation (admin)
  doubtBot.js          # grounded Q&A: system prompt + lessons + transcripts + posts
  moderation.js        # content-safety check for posts/comments
  recommendations.js   # heuristic + optional embedding ranking

Backend/src/controllers/ai.controller.js
Backend/src/routes/ai.routes.js
Backend/src/middleware/aiLimiter.js     # stricter than authLimiter, e.g. 20 req/hour/user
```

### New Prisma models (draft)

```prisma
model AiConversation {
  id        Int         @id @default(autoincrement())
  userId    Int
  courseId  Int
  createdAt DateTime    @default(now())
  user      User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  course    Course      @relation(fields: [courseId], references: [id], onDelete: Cascade)
  messages  AiMessage[]

  @@unique([userId, courseId])
}

model AiMessage {
  id             Int            @id @default(autoincrement())
  conversationId Int
  conversation   AiConversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  role           String         // "user" | "assistant"
  content        String
  createdAt      DateTime       @default(now())
}
```

Plus: `Lesson.transcript String?` (and optionally `Lesson.summary String?`).

### Wiring (in `src/app.js`, after removing the duplicate mounts)

```js
app.use("/api/courses", courseRoutes);      // add /:courseId/ask inside course.routes.js
app.use("/api/admin/ai", protect, restrictTo("ADMIN"), aiAdminRoutes);
```

### Example flow — Doubt Bot (`POST /api/courses/:courseId/ask`)

1. `protect` → user; `requireCourseAccess(user, courseId, "ask questions")` (enrolled or ADMIN).
2. `aiLimiter` per-user check (also deduct N `User.points` as metering, using existing field).
3. Load course + lessons (+ transcripts) + last K community posts → build context block.
4. System prompt: *"You are a patient teacher for rural women SHG members. Answer in the
   user's language (Hindi/English), simple short sentences, from the course material only.
   If unsure, say so and suggest asking in the community."*
5. Call Gemini; **stream the response** via SSE (`res.write` chunks) — add a small
   `streamHandler` util; frontend uses `fetch` + `ReadableStream`.
6. Persist user + assistant messages to `AiMessage`.

### Environment additions (never commit — `.env` already gitignored)

```
GEMINI_API_KEY=...
AI_MODEL=gemini-2.0-flash          # cheap + fast
AI_ENABLED=true                     # kill-switch per deployment
```

### Frontend additions

```
frontend/src/lib/aiApi.js                    # askQuestion(courseId, q), conversations
frontend/src/features/ai/AskButton.jsx        # floating "पूछो / Ask" on lesson page
frontend/src/features/ai/ChatPanel.jsx        # streaming chat, hi/en toggle, voice mic
frontend/src/features/admin/AiOutlinePanel.jsx # admin: generate outline → prefill form
```
Reuse `src/lib/api.js` fetch wrapper (cookies already handled) and `next-intl` for UI strings.

---

## 4. Safety & privacy guardrails (important for this user base)

1. **Never send PII to the LLM** — no `name`, `email`, `district`, `shgName`.
   Context = occupation label + course text + transcripts only. Truncate transcripts (~15k chars).
2. **Grounded answers only** — prompt forbids advice outside the course; medical/veterinary
   claims redirect to "consult the local expert/extension officer". These occupations
   (dairy, poultry, sericulture) invite health questions.
3. **Rate limit + points metering** — reuse `buildLimiter` pattern from
   `src/middleware/rateLimiter.js:4`; per-user hourly cap; return 429 via existing `ApiError`
   so the frontend error path stays uniform.
4. **AI disclosure** — label AI replies visibly ("AI सहायक / AI Assistant") so members know
   it isn't a human moderator or government advice.
5. **Moderation is advisory** — AI flags, ADMIN decides; never auto-delete a member's post.
6. **Fail gracefully** — if the API is down, return a friendly fallback pointing to the
   community forum (existing `errorHandler` shape: `{ success:false, message }`).
7. **Content retention** — keep `AiMessage` only as long as the account; purge with the
   existing `onDelete: Cascade` convention when a user/course is deleted.
8. **Prompt-injection hygiene** — user text goes in a delimited block, never in the system
   prompt; ignore instructions embedded in community posts that get pulled into context.

---

## 5. Phased roadmap

| Phase | Scope | Effort | Demo value |
|---|---|---|---|
| **1** | Admin AI Course Assistant (outline + bilingual description) + `ai.routes.js` scaffold + Gemini adapter + admin limiter | ~2–3 days | ★★★ |
| **2** | Lesson transcripts + Course Doubt Bot (stateless → then persisted chat, streaming) | ~1 week | ★★★★★ |
| **3** | Community moderation hook + admin digest | ~3 days | ★★ |
| **4** | Voice in/out + auto-translation of admin content into `hi` | ~1 week | ★★★★ |
| **5** | Recommendations + NL search (in-memory embeddings) | ~3 days | ★★ |

Suggested first PR: Phase 1 only — smallest surface area, touches only `ADMIN`-gated routes,
proves the Gemini adapter + rate limiting pattern that Phase 2 reuses.

---

## 6. Cost & quota notes

- Gemini free tier (~1500 req/day on flash models) is enough for a campus demo.
- Phase 2 transcripts: fetch **once at lesson creation**, store in `Lesson.transcript`,
  never re-fetch per question (saves quota and latency).
- Keep prompts compact: system prompt (~300 tokens) + selected lesson transcripts
  (top-3 by keyword match) + question. Avoid stuffing all posts into context.
- Rough estimate: a 500-token grounded answer on a flash model ≈ fractions of a rupee;
  1000 demo chats are effectively free on the free tier.

---

## 7. Quick-start checklist (when you begin implementation)

- [ ] Remove duplicate route mounts in `Backend/src/app.js:23-29`
- [ ] `npm i @google/genai` in `Backend/`
- [ ] Add `GEMINI_API_KEY`, `AI_MODEL`, `AI_ENABLED` to `Backend/.env`
- [ ] Create `src/services/ai/gemini.js` adapter with graceful error → `ApiError`
- [ ] Create `src/routes/ai.routes.js` + mount once in `app.js`
- [ ] Add `aiLimiter` (per-user, stricter than auth)
- [ ] Prisma: add `Lesson.transcript`, `AiConversation`, `AiMessage` → `prisma migrate dev`
- [ ] Admin outline endpoint (Phase 1) → verify with curl → then UI panel
- [ ] Phase 2: transcript fetcher + grounded prompt + SSE streaming

---

*Generated as a read-only audit; no application code was changed.*
