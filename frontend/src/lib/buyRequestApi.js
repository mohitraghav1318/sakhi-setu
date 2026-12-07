import { apiFetch } from "@/lib/api";

// Buy requests API (cookie login on every call).
// Contract: docs/reports/phase4a-buy-requests-api.md → "Endpoint reference (for Phase 4b)".
const BASE = "/api/buy-requests";

// Drops empty values so `?q=` etc. are not sent.
function toQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") qs.set(key, String(value));
  });
  const text = qs.toString();
  return text ? `?${text}` : "";
}

// BUYER only. body: { title, description, category, quantity, unit, district?, state?, neededBy? }
export function createBuyRequest(body) {
  return apiFetch(BASE, { method: "POST", body: JSON.stringify(body) });
}

// BUYER only: own requests, every status, newest first.
export function listMyBuyRequests() {
  return apiFetch(`${BASE}/mine`, { method: "GET" });
}

// BUYER only (owner): status "OPEN" | "CLOSED".
export function updateBuyRequestStatus(requestId, status) {
  return apiFetch(`${BASE}/${encodeURIComponent(requestId)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// SHG_MEMBER / ADMIN only. params: { q, category, state, district, page, limit } → BoardPage
export function listBuyRequestBoard(params) {
  return apiFetch(`${BASE}${toQuery(params)}`, { method: "GET" });
}

// Public (no login): newest open requests for the home page, without buyer name/phone.
export function listLatestBuyRequests(limit = 4) {
  return apiFetch(`${BASE}/latest${toQuery({ limit })}`, { method: "GET" });
}
