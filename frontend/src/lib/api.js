const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

// Builds the Error thrown for a non-2xx response. `message` is unchanged for
// existing callers; `status` and `errors` (the validation list, or []) are extra,
// and `retryAfterSec` is set only on the AI window-limit 429.
function toApiError(res, data) {
  const error = new Error(data?.message || "Something went wrong. Please try again.");
  error.status = res.status;
  error.errors = Array.isArray(data?.errors) ? data.errors : [];
  if (Number.isFinite(data?.retryAfterSec)) error.retryAfterSec = data.retryAfterSec;
  return error;
}

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include", // sends/receives the httpOnly JWT cookie
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) throw toApiError(res, data);

  return data;
}

// Multipart variant for file uploads. Lets the browser set the
// Content-Type boundary; still throws Error(message) on failure.
export async function apiFetchForm(path, formData, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    ...options,
    method: options.method || "POST",
    body: formData,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) throw toApiError(res, data);

  return data;
}
