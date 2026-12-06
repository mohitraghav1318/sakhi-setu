import { apiFetch } from "@/lib/api";

// Public marketplace API (no login needed).
// Contract: docs/reports/phase3a-marketplace-api.md → "Endpoint reference".
const BASE = "/api/marketplace";

// Drops empty values so `?q=` etc. are not sent (the API treats "" as not sent anyway).
function toQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") qs.set(key, String(value));
  });
  const text = qs.toString();
  return text ? `?${text}` : "";
}

// params: { q, category, state, district, sort, page, limit } → ProductPage
export function listProducts(params) {
  return apiFetch(`${BASE}/products${toQuery(params)}`, { method: "GET" });
}

export function getProduct(productId) {
  return apiFetch(`${BASE}/products/${encodeURIComponent(productId)}`, { method: "GET" });
}

export function getShop(sellerId) {
  return apiFetch(`${BASE}/shops/${encodeURIComponent(sellerId)}`, { method: "GET" });
}

export function listCategories() {
  return apiFetch(`${BASE}/categories`, { method: "GET" });
}

// body: { productId | sellerId, buyerName, buyerPhone, message, website }
export function sendInquiry(body) {
  return apiFetch(`${BASE}/inquiries`, { method: "POST", body: JSON.stringify(body) });
}
