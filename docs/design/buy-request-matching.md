# Design: Buy Request ↔ Seller Matching (Roadmap 2.2)

> Status: DRAFT, 8 Dec 2026. Depends on: ai-layer.md. Followed by: notifications.md.

## 1. Problem
Buy Requests sit on a board; a seller has to scroll and guess which ones fit. Buyers wait without replies.

## 2. Key insight (keep it simple)
`BuyRequest.category` and `Product.category` already use the same `Occupation` enum, and both sides have `district`/`state`.
**v1 matching needs no AI at all.** AI only adds keywords to rank better inside a category.

## 3. Matching v1 (no AI)
A seller matches an OPEN buy request when:
- seller is ACTIVE, and
- seller has ≥1 ACTIVE product in the request's `category`.

Ranking score (computed in the query/service):
| Signal | Points |
|---|---|
| same district | +3 |
| same state | +1 |
| seller has a product whose title/description contains a request keyword | +2 per keyword (max +6) |
| request is newer | tiebreak by `createdAt desc` |

## 4. Where AI fits (v2, same task)
On buy-request **create** (write time), call `BUY_REQUEST_PARSE`:
→ `{ keywords: ["aam", "achaar", "mango pickle"], … max 6 }` (Hindi + English + Hinglish variants).
Stored in `BuyRequest.keywords String[] @default([])`.
- One AI call per request instead of per page view.
- If AI fails → save the request anyway with empty keywords (matching v1 still works). **AI failure must never block a buyer.**
- Backfill script for existing requests: `scripts/backfillBuyRequestKeywords.js`.

## 5. API
- `GET /api/buy-requests/for-me` — seller only. Top 20 OPEN requests ranked by score, each with `matchReasons: ["SAME_DISTRICT", "CATEGORY", "KEYWORD"]` (enum keys, translated in UI).
- Existing create endpoint: add the parse step.

## 6. Frontend
- Seller dashboard: "आपके लिए माँग" section (top 5 + link).
- Buy Requests page: "मेरे लिए" tab for sellers; reason chips on each card.
- Restyle Buy Requests page to the design system in the same task.

## 7. Performance
Data is tiny (tens of rows). Do it in one Prisma query + scoring in JS. Revisit with SQL scoring only past ~5k open requests.

## 8. Metrics
- % of OPEN requests that get ≥1 inquiry/contact within 7 days (before vs after).
- Clicks on "for me" cards (later, with ProductView/events).

## 9. Decisions
- Match at read time, parse keywords at write time. Rejected: precomputed match table (stale when products change; overkill).
- No embeddings. Rejected: vector search (tiny data, new infra).
