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
- Per-user daily limits that survive restarts.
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
  usage.js        → logUsage(), checkDailyLimit(userId, feature)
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
        1. checkDailyLimit(user, feature)   → 429 Hindi message if over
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
- The index makes the daily-limit count query cheap.

## 7. Daily limits

`checkDailyLimit` = `count(AiUsage where userId, feature, success = true, createdAt >= start of today IST)`.

| Feature | Limit / user / day | Note |
|---|---|---|
| COURSE_OUTLINE | 20 | admin only |
| DOUBT_BOT | 30 | |
| LISTING_DRAFT | 15 | Stage 2 |
| BUY_REQUEST_PARSE | — | system call, on create; covered by `buyRequestLimiter` |

Limits live in one config object in `usage.js`, so they're easy to tune.
Keep the existing in-memory limiters as a short-window burst guard; the DB limit is the daily cap.
Decision to revisit: count only successful calls (fair to users) vs all calls (protects quota). Starting with successful.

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
4. Add `usage.js` (logUsage in `finally`, checkDailyLimit) and wire into both features.
5. Move prompts into `prompts/`.

Each step is small and shippable on its own.

## 10. What could break

| Risk | Mitigation |
|---|---|
| Refactor changes DoubtBot/outline behaviour | Step 1–2 are pure moves; run `doubtBot.test.js`; manual check of both features |
| Logging failure breaks the AI request | `logUsage` catches its own errors and only console.errors |
| Token counts missing from response | Fields nullable |
| IST day boundary bugs | One helper `startOfTodayIST()`, used everywhere |
| Neon cold start adds latency to limit check | Acceptable; single indexed count |

## 11. Success metric

- 100% of AI calls produce an `AiUsage` row.
- Can answer with one query: "AI calls per feature this week, success rate, avg latency".
- No new feature in Stage 2 imports `@google/genai` directly.

## 12. Decisions (copy to ROADMAP when accepted)

- 8 Dec 2026 — Keep Gemini (`@google/genai`), already integrated, free tier, handles Hindi. Rejected: OpenAI/Groq (new key, cost, rework).
- 8 Dec 2026 — DB-based daily limits instead of Redis. Rejected: Upstash Redis (extra service; volume too low to need it).
- 8 Dec 2026 — Don't store prompt/answer text. Rejected: full logging (privacy, DB size).
