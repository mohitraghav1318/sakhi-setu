import { apiFetch, apiFetchForm } from "@/lib/api";

// Seller ("My Shop") API. Contract: docs/reports/phase2a-seller-api.md.
const BASE = "/api/seller";

export function getMySellerProfile() {
  return apiFetch(`${BASE}/profile/me`, { method: "GET" });
}

export function createSellerProfile(body) {
  return apiFetch(`${BASE}/profile`, { method: "POST", body: JSON.stringify(body) });
}

export function updateSellerProfile(body) {
  return apiFetch(`${BASE}/profile/me`, { method: "PATCH", body: JSON.stringify(body) });
}

export function listMyProducts() {
  return apiFetch(`${BASE}/products`, { method: "GET" });
}

export function getMyProduct(productId) {
  return apiFetch(`${BASE}/products/${productId}`, { method: "GET" });
}

export function createProduct(body) {
  return apiFetch(`${BASE}/products`, { method: "POST", body: JSON.stringify(body) });
}

export function updateProduct(productId, body) {
  return apiFetch(`${BASE}/products/${productId}`, { method: "PATCH", body: JSON.stringify(body) });
}

export function deleteProduct(productId) {
  return apiFetch(`${BASE}/products/${productId}`, { method: "DELETE" });
}

// files: File[] (1–4). Sent as multipart field `images`.
export function uploadProductImages(productId, files) {
  const formData = new FormData();
  files.forEach((file) => formData.append("images", file));
  return apiFetchForm(`${BASE}/products/${productId}/images`, formData);
}

export function deleteProductImage(productId, imageId) {
  return apiFetch(`${BASE}/products/${productId}/images/${imageId}`, { method: "DELETE" });
}
