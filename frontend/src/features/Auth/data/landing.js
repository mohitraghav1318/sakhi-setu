// Where to go after login/register when the URL has no ?redirect=.
// Buyers only use the buy requests pages; everyone else keeps the dashboard.
export function landingPath(user, redirectTo) {
  if (redirectTo) return redirectTo;
  return user?.role === "BUYER" ? "/buy-requests/mine" : "/dashboard";
}
