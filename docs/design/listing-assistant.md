# Design: AI Listing Assistant (Roadmap 2.1)

> Status: DRAFT, 8 Dec 2026. Depends on: ai-layer.md (Stage 1).

## 1. Problem
Sellers know their product but struggle to write a title/description, pick a category and decide a price. Empty or weak listings → no buyers.

## 2. User flow (My Shop → Add/Edit product)
1. Seller taps **"AI से लिखवाएँ"** above the product form.
2. Types (or later, speaks) a rough line: *"aam ka achaar, 500 gram, ghar ka bana, sarson ke tel mein"*. Optional: picks one uploaded product photo.
3. Gets a draft in ~5 s: title, description, category, unit, suggested price range, photo tips.
4. Draft **fills the form fields**; seller edits anything; presses the normal **Save**.
Nothing is saved by the AI step.

## 3. API
`POST /api/ai/listing-draft` — `protect`, active seller only, burst limiter + window limit (LISTING_DRAFT, 5 per 10 min).

Request:
```json
{ "text": "string, 5–500 chars", "imageUrl": "optional Cloudinary URL of the seller's own upload", "locale": "hi|en" }
```
Response `data`:
```json
{
  "title": "string ≤ 80",
  "description": "string ≤ 600",
  "category": "Occupation enum key",
  "unit": "ProductUnit enum key",
  "priceRange": { "min": 0, "max": 0 },
  "photoTips": ["string ≤ 120", "… max 3"]
}
```
- `title`/`description` come back **in the seller's locale** (Product has one title/description field, not hi+en — so no bilingual output).
- `category`/`unit` must be valid enum keys; if invalid → dropped (field left for the seller), not an error.
- `priceRange` is a hint shown next to the price input, never auto-filled.
- `imageUrl` must be a Cloudinary URL from our account (check prefix) → prevents using us as a free image-analysis proxy.

## 4. Prompt notes (`prompts/listingDraft.js`)
- Give the model the allowed enum keys with Hindi labels.
- Rules: simple words, no false claims ("organic", "100% pure") unless the seller said them, no prices inside the description, no emoji.
- Gemini structured output (`responseSchema`) + our `schemas.js` validation.

## 5. Frontend
- `features/MyShop/components/AiDraftBox/` (button, textarea, loading, error).
- Form fields get the draft via the existing form state setter; mark AI-filled fields with a small "AI सुझाव" chip until edited.
- AI unavailable / limit reached → friendly message; the manual form keeps working.
- This task also restyles My Shop to the landing design system.

## 6. Metrics
- `AiUsage` rows for LISTING_DRAFT.
- **Acceptance rate:** add `aiAssisted Boolean @default(false)` on Product, set when the form was filled by a draft → "% of new products made with AI".
- (Later) edit distance between draft and saved title.

## 7. Risks
| Risk | Mitigation |
|---|---|
| AI invents claims (organic, health benefits) | Prompt rule + seller always reviews; note in UI "जाँच कर ही सेव करें" |
| Wrong price advice | Range only, labelled as suggestion |
| Image cost/latency | Image optional; one image max |
| Prompt injection in seller text | Output is only form text, validated; no tools, no DB writes |

## 8. Out of scope
Voice input (3.4), auto-translation of existing products, bulk listing.
