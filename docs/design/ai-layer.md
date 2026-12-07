# Design: AI Layer (Roadmap Stage 1)

> Status: DRAFT, 8 Dec 2026. Owner: Mohit. Tasks: ROADMAP 1.1–1.5.

## 1. Problem

AI is about to go from 2 features (admin course outline, DoubtBot) to 5+ (listing assistant, buy-request matching, …).
Today the Gemini plumbing (client, retry, timeout, error mapping, logging) lives inside `services/aiCourse.service.js`, and the DoubtBot calls into it.
If each new feature copies that pattern we get:
- the model name, retry rules and error messages scattered across files,
- no record of who used how much AI (the free Gemini quota is shared by every user),
- limits that reset on every Render restart (`aiLimiter`/`askLimiter` are in-memory).

## 2. Goals / Non-goals

**Goals**
- One place that talks to Gemini. Features only describe *what* they want (prompt + output schema).
- Every AI call logged (who, which feature, tokens, latency, ok/fail).
- Per-user abuse limits (1/sec burst + rolling 10-minute window) that survive restarts.
- AI output is always validated before the app uses it.

**Non-goals (for now)**
- Multiple providers / fallback models (one wrapper makes it easy later).
- Streaming responses.
- Embeddings / vector search.
- Admin UI for usage (a SQL query / Prisma Studio is enough at first).

## 3. Design principle

**AI only suggests; the user decides.** AI never writes product/course data to the DB on its own. It returns a draft, the user edits, and the normal API saves it.
Exception: derived metadata (e.g. buy-request keywords in Stage 2) — stored, but never shown as the user's own words.

## 4. Folder structure

```
Backend/src/services/ai/
  aiClient.js     → getClient(), callModel({ feature, prompt, config, userId })
                    model from env (AI_MODEL), timeout, retry on transient errors,
                    error → ApiError mapping (moved from aiCourse.service.js)
  usage.js        → logUsage(), checkWindowLimit(userId, feature)
  schemas.js      → small validators per feature (hand-written, like utils/validators.js)
  prompts/
    courseOutline.js
    doubtBot.js
    listingDraft.js   (Stage 2)
```

Feature services (`aiCourse.service.js`, `doubtBot.service.js`, later `listingAssistant.service.js`) keep their business logic and call `callModel()`.

## 5. Flow of one AI request

```
route (protect, restrictTo)
  → controller
    → feature service
        1. checkWindowLimit(user, feature)  → 429 + retryAfterSec if over
        2. build prompt (prompts/<feature>.js)
        3. callModel()                      → timeout + retry + error mapping
        4. validate output (schemas.js)     → 502 if unusable
        5. logUsage(...)                    → always, success or failure (in finally)
    → { success, data }
```

## 6. Data model

```prisma
model AiUsage {
  id           Int      @id @default(autoincrement())
  userId       Int?
  user         User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  feature      AiFeature
  model        String
  inputTokens  Int?
  outputTokens Int?
  latencyMs    Int
  success      Boolean
  errorCode    String?            // "TIMEOUT", "RATE_LIMITED", "INVALID_OUTPUT", …
  createdAt    DateTime @default(now())

  @@index([userId, feature, createdAt])
}

enum AiFeature {
  COURSE_OUTLINE
  DOUBT_BOT
  LISTING_DRAFT
  BUY_REQUEST_PARSE
}
```

- `userId` nullable + `SetNull`: deleting a user must not delete usage history.
- Prompt/answer text is **not** stored (privacy + DB size).
- The index makes the 10-minute window query cheap.

## 7. Usage limits (rolling 10-minute window)

**Purpose: stop abuse, not ration users.** No daily caps, no paid tiers — the app will never charge users for AI.

Two layers:
1. **Burst guard — max 1 AI request per second per user.** In-memory limiter (existing `buildLimiter` pattern). Resetting on a Render restart is fine for a 1-second window.
2. **Window limit — N requests per 10 minutes per user per feature**, DB-based (`AiUsage`), so it survives restarts. Works like Claude's usage window: the clock starts at the user's first request; once N are used, AI is locked until 10 minutes after that first request, then it frees up again.

Implementation (`checkWindowLimit(userId, feature)` in `usage.js`):
- Load the user's `AiUsage` rows for that feature from the last 10 minutes (oldest first).
- If count < N → allow.
- Else → 429 with `retryAfterSec = (oldest.createdAt + 10 min) - now`, so the UI can show *"AI 4 मिनट बाद फिर से उपलब्ध होगा"*.
- (This is a sliding window anchored at the oldest call in the window; for a user it behaves like "10 minutes from my first message".)

| Feature | N per 10 min | Note |
|---|---|---|
| DOUBT_BOT | 10 | chatty, many short questions |
| LISTING_DRAFT | 5 | one product usually needs 1–2 drafts |
| COURSE_OUTLINE | 10 | admin only |
| BUY_REQUEST_PARSE | — | system call on create; covered by `buyRequestLimiter` |

What counts: every request that reached Gemini (success **or** model error). Requests rejected by our own validation (400) or by the limiter itself (429) do **not** count.
Limits live in one config object in `usage.js`.

## 8. Error handling

Reuse the existing mapping, moved into `aiClient.js`:
- 429 / quota → "AI is busy…" ; overloaded → 503 ; bad model → 502 ; timeout → 504-style message.
- Invalid output → 502 "AI returned an unusable answer".
- All messages go through `translateApiError` on the frontend for Hindi.
- AI being down must never break the non-AI part of a page (forms still work manually).

## 9. Migration plan (order of work)

1. Create `services/ai/aiClient.js` by **moving** client/retry/timeout/error code out of `aiCourse.service.js` (no behaviour change).
2. Point `aiCourse.service.js` and `doubtBot.service.js` at it. Existing `doubtBot.test.js` must still pass.
3. Add `AiUsage` + enum (`migrate dev --create-only`, read SQL, apply).
4. Add `usage.js` (logUsage in `finally`, checkWindowLimit) and wire into both features.
5. Move prompts into `prompts/`.

Each step is small and shippable on its own.

## 10. What could break

| Risk | Mitigation |
|---|---|
| Refactor changes DoubtBot/outline behaviour | Step 1–2 are pure moves; run `doubtBot.test.js`; manual check of both features |
| Logging failure breaks the AI request | `logUsage` catches its own errors and only console.errors |
| Token counts missing from response | Fields nullable |
| Clock skew between app and DB | Use DB time (`now()`) for both writes and window queries |
| Neon cold start adds latency to limit check | Acceptable; single indexed count |

## 11. Success metric

- 100% of AI calls produce an `AiUsage` row.
- Can answer with one query: "AI calls per feature this week, success rate, avg latency".
- No new feature in Stage 2 imports `@google/genai` directly.

## 12. Decisions (copy to ROADMAP when accepted)

- 8 Dec 2026 — Keep Gemini (`@google/genai`), already integrated, free tier, handles Hindi. Rejected: OpenAI/Groq (new key, cost, rework).
- 8 Dec 2026 — Abuse limits, not quotas: 1/sec burst (in-memory) + N per rolling 10 min (DB). No daily caps, no paid AI tier — users never pay for AI. (Mohit)
- 8 Dec 2026 — DB-based window limits instead of Redis. Rejected: Upstash Redis (extra service; volume too low to need it).
- 8 Dec 2026 — Don't store prompt/answer text. Rejected: full logging (privacy, DB size).
