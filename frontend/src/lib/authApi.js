import { apiFetch } from "./api";

// role: "SHG_MEMBER" (default) | "BUYER". A buyer sends no shgName/occupation
// and must send a phone; for an SHG member the phone is optional.
export function registerUser({ role = "SHG_MEMBER", name, email, password, phone, shgName, district, state, occupation }) {
  const body =
    role === "BUYER"
      ? { role, name, email, password, phone, district, state }
      : { role, name, email, password, shgName, district, state, occupation, ...(phone ? { phone } : {}) };
  return apiFetch("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function loginUser({ email, password }) {
  return apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function logoutUser() {
  return apiFetch("/api/auth/logout", { method: "POST" });
}

export function forgotPasswordRequest({ email }) {
  return apiFetch("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPasswordRequest({ token, newPassword }) {
  return apiFetch("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
  });
}
