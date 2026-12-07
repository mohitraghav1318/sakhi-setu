// Where to go after login/register (or when an already-logged-in user opens them).
// Buyers only use the buy requests pages; everyone else keeps the dashboard.
const AUTH_PAGES = ["/login", "/register"];
const LOCALE_PREFIX = /^\/(hi|en)(?=\/|$)/;

// ?redirect= is user-controlled: accept only a same-site path ("/x", not "//x"
// or "/\x", which browsers treat as another host) that is not an auth page.
export function isSafeRedirect(redirectTo) {
  if (typeof redirectTo !== "string" || !redirectTo.startsWith("/")) return false;
  if (redirectTo.startsWith("//") || redirectTo.startsWith("/\\")) return false;
  const path = redirectTo.split(/[?#]/)[0].replace(LOCALE_PREFIX, "") || "/";
  return !AUTH_PAGES.some((page) => path === page || path.startsWith(`${page}/`));
}

export function landingPath(user, redirectTo) {
  if (isSafeRedirect(redirectTo)) return redirectTo;
  return user?.role === "BUYER" ? "/buy-requests/mine" : "/dashboard";
}
