# Design: Notifications (Roadmap 2.3)

> Status: DRAFT, 8 Dec 2026. Completes the core loop: list → match → **notify**.

## 1. Problem
A match or an inquiry the seller never sees is worthless. Today sellers must open My Shop to discover inquiries.

## 2. Scope v1 — in-app only
Bell icon in the Navbar with unread count + a notifications page. No email/WhatsApp/push yet.

## 3. Events
| Type | Recipient | Trigger |
|---|---|---|
| `NEW_INQUIRY` | seller | inquiry created on their shop/product |
| `BUY_REQUEST_MATCH` | matching sellers (top 10 by score) | buy request created |
| `SELLER_SUSPENDED` / `PRODUCT_REMOVED` | seller | admin moderation |

## 4. Data model
```prisma
model Notification {
  id        Int              @id @default(autoincrement())
  userId    Int
  user      User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      NotificationType
  data      Json             // ids only, e.g. { buyRequestId: 4 } — text is built in the UI via i18n
  readAt    DateTime?
  createdAt DateTime         @default(now())
  @@index([userId, readAt])
}
```
- Store **enum + ids, not sentences** → works in Hindi and English (same rule as other enums).
- If the linked item is deleted, the UI shows "यह अब उपलब्ध नहीं है".

## 5. API
- `GET /api/notifications?cursor=` — 20 per page, newest first.
- `GET /api/notifications/unread-count`
- `POST /api/notifications/read` — `{ ids }` or `{ all: true }`

## 6. Delivery
- `services/notification.service.js` → `notify(userIds, type, data)`; called **after** the main write succeeds, wrapped in try/catch (a failed notification must not fail the inquiry).
- Frontend polls `unread-count` every 60 s while the tab is visible (no WebSockets: Render free tier sleeps; polling is enough).
- Retention: delete read notifications older than 60 days (script, run manually).

## 7. Metrics
- % of inquiries the seller opens within 24 h (needs `readAt`).

## 8. Later
Email digest (Nodemailer already set up), WhatsApp via a provider, web push with the PWA.
