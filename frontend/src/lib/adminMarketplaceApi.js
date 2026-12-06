import { apiFetch } from "@/lib/api";

// Admin marketplace moderation API (ADMIN cookie on every call).
// Contract: docs/reports/phase5a-admin-api.md → "Endpoint reference (for Phase 5b)".
const BASE = "/api/admin/marketplace";

// Drops empty values so `?q=` etc. are not sent.
function toQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") qs.set(key, String(value));
  });
  const text = qs.toString();
  return text ? `?${text}` : "";
}

const patchStatus = (path, status) => apiFetch(path, { method: "PATCH", body: JSON.stringify({ status }) });

export const getMarketplaceStats = () => apiFetch(`${BASE}/stats`, { method: "GET" });

// params: { q, status, page, limit } → { items, page, limit, total, totalPages }
export const listAdminSellers = (params) => apiFetch(`${BASE}/sellers${toQuery(params)}`, { method: "GET" });
export const listAdminProducts = (params) => apiFetch(`${BASE}/products${toQuery(params)}`, { method: "GET" });
export const listAdminBuyRequests = (params) => apiFetch(`${BASE}/buy-requests${toQuery(params)}`, { method: "GET" });

// status: ACTIVE | SUSPENDED
export const setSellerStatus = (id, status) => patchStatus(`${BASE}/sellers/${encodeURIComponent(id)}`, status);
// status: ACTIVE | HIDDEN | REMOVED
export const setProductStatus = (id, status) => patchStatus(`${BASE}/products/${encodeURIComponent(id)}`, status);
// status: OPEN | CLOSED
export const setBuyRequestStatus = (id, status) => patchStatus(`${BASE}/buy-requests/${encodeURIComponent(id)}`, status);

// Demo data (users with an @demo-lms.in email): counts → { users, shops, products, images, inquiries,
// buyRequests, enrollments, posts, comments }; delete → { deleted: <same counts> }.
export const getDemoDataCounts = () => apiFetch(`${BASE}/demo-data`, { method: "GET" });
export const deleteDemoData = () => apiFetch(`${BASE}/demo-data`, { method: "DELETE" });
