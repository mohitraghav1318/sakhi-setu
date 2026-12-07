# Logged-in users still see /login and /register

Date: 2026-12-07 · Area: `frontend/src/features/Auth`

## Symptom

On production, a logged-in user who opens `/login` sees the login form, while the header correctly shows Dashboard / Log out. `/register` behaves the same way.

## Root cause

The only redirect on these pages ran **after a form submit** (`useLogin.handleSubmit` / `useRegister.handleSubmit` → `router.push(landingPath(...))`). Nothing reacted to a session that already existed when the page loaded. `middleware.js` runs only next-intl and cannot see the auth cookie, because the cookie belongs to the API's domain (Render), not the frontend's. So the guard has to run on the client, from `AuthContext`.

A second problem: `landingPath` returned any `?redirect=` value unchanged. `/login?redirect=//evil.com` therefore sent the user to `//evil.com` after login, which the browser treats as another host (an open redirect).

## Fix (diff summary)

| File | Change |
|---|---|
| `features/Auth/data/landing.js` | New `isSafeRedirect()`. `?redirect=` is accepted only if it starts with `/`, does not start with `//` or `/\`, and its path (with any `hi`/`en` locale prefix, query and hash removed) is not `/login` or `/register`. Otherwise `landingPath` falls back to the role default (`/buy-requests/mine` for a BUYER, `/dashboard` for everyone else). |
| `features/Auth/data/landing.test.js` | New: 4 `node:test` cases (role defaults, safe redirect kept, off-site/malformed rejected, auth pages rejected). |
| `features/Auth/Login/hooks/useLogin.js` | Reads `{ user, isLoading }` from `useAuth()`. A `useEffect` calls `router.replace(landingPath(user, redirectTo))` when `!isLoading && user`. Returns `isRedirecting = isLoading \|\| !!user`. `handleSubmit` now only `await refreshUser()`, and the effect does the navigation (see the note below). |
| `features/Auth/Register/hooks/useRegister.js` | Same guard, same change to `handleSubmit`. |
| `features/Auth/Login/Login.jsx`, `Register/Register.jsx` | While `isRedirecting`, render the existing `InfoScreen` loader with `common.loading` instead of the form, so the form doesn't flash. |

Note on `handleSubmit`: if it kept its own `router.push`, a successful submit would navigate twice, `push` from the handler and then `replace` from the effect once `user` is set. Now the effect is the only redirect. It uses `replace`, so Back no longer returns to the login form.

No new strings (the loader reuses `common.loading` in both locales), no colors or styles, and no other files were touched.

## Verification

### Unit test

```
$ node --test src/features/Auth/data/landing.test.js
# tests 4
# pass 4
# fail 0
```

### Build (`frontend/`, `npm run build`, tail)

```
├ ƒ /[locale]/login
├ ƒ /[locale]/marketplace
...
├ ƒ /[locale]/register
├ ƒ /[locale]/reset-password
└ ƒ /[locale]/shop/[sellerId]

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

`npx eslint src/features/Auth` reports no problems.

### Runtime (headless Chrome via playwright-core, `npm start` build on :3000, API on :5000)

Disposable test user: `mkt-test-authguard+20261207@example.com` (SHG_MEMBER), created through `POST /api/auth/register`, then its cookies were cleared so the login could go through the UI. An init script watched the DOM for a password field, to catch any flash of the form before the redirect (`formFlashed`).

```
setup register: 201 true
(c) logged out, form shown at: /hi/login?redirect=//evil.com
(c) after submit landed on: http://localhost:3000/hi/dashboard
(a) opened /hi/login → /hi/dashboard  formFlashed=false
(a) opened /en/register → /en/dashboard  formFlashed=false
(a) opened /hi/login?redirect=/courses → /hi/courses  formFlashed=false
(b) logout: 200
(b) after logout, /hi/login stays at: /hi/login  form visible: true
```

- **a)** Logged in, `/hi/login` and `/en/register` both redirect to `/dashboard`, and the form never reaches the DOM. A safe `?redirect=/courses` is still honored.
- **b)** After logout, `/hi/login` shows the form and stays put.
- **c)** `?redirect=//evil.com` is ignored, and login lands on `/hi/dashboard`.

BUYER → `/buy-requests/mine` is covered by the unit test only, not by a browser run.

## Follow-ups

- The test user still exists. `node Backend/scripts/cleanupTestData.js` lists it; delete it with `--confirm` only when Mohit decides to.
- ~~If `registerUser`/`loginUser` succeeds but the `/me` call after it fails, the page stays on the form with no error.~~ Fixed below.

## Follow-up: error when the session check fails (2026-12-07)

### Problem

After a successful `loginUser`/`registerUser`, `handleSubmit` calls `refreshUser()` (`GET /api/auth/me`). If that call fails, `refreshUser` returns `null`. The redirect effect then never fires, and the form came back with no message, although the auth cookie is set.

### Change

- `useLogin.js` / `useRegister.js` `handleSubmit`: `const me = await refreshUser(); if (!me) setFormError(...)`. Login uses `t("errors.sessionFailed")` (namespace `login`), register uses `tErrors("sessionFailed")` (namespace `register.errors`).
- New key `errors.sessionFailed` in `messages/{en,hi}/login.json` and `messages/{en,hi}/register.json`:
  - EN: "You're signed in, but we couldn't load your account. Please refresh the page."
  - HI: "साइन इन हो गया है, लेकिन आपका खाता लोड नहीं हो सका। कृपया पेज रीफ़्रेश करें।" (gender-neutral, since buyers are not only women)
- The error persists while the loader briefly replaces the form, because the hook's state lives in the `Login`/`Register` component, which stays mounted. Refreshing the page fixes it, as the message says: the cookie is valid, so the next `/me` succeeds and the redirect runs.

### Verification

`npm run build`: exit 0, tail:

```
└ ƒ /[locale]/shop/[sellerId]

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

`npx eslint src/features/Auth`: clean.

**Simulating the failure.** Instead of editing `getCurrentUser`, the browser test aborts every `GET /api/auth/me` request (`page.route(...).abort("failed")`). `fetch` then rejects inside `apiFetch`, so the real, unmodified `getCurrentUser()` throws, which is the requested simulation with no source change to revert. "Revert" means `page.unroute(...)` in the same run.

Disposable user: `mkt-test-sessionfail+20261207@example.com` (SHG_MEMBER), created through `POST /api/auth/register`. Headless Chrome, `npm start` build on :3000, API on :5000:

```
setup register: 201 true
[sim ON ] en: POST /login → 200; error shown=true; still on /en/login
[sim ON ] hi: POST /login → 200; error shown=true; still on /hi/login
[sim ON ] /me requests aborted: 4
[sim OFF] en: POST /login → 200; landed on /en/dashboard; error shown=false
```

- With the simulation on, login itself succeeds (200), the exact EN and HI messages are shown, and the user stays on `/login`.
- With the simulation off, normal login redirects to `/dashboard` and no error is shown.
- Register uses the same code path and the same key in `register.errors`. It was covered by the build only, not by a browser run.

The test users `mkt-test-authguard+20261207@example.com` and `mkt-test-sessionfail+20261207@example.com` still exist. `cleanupTestData.js --confirm` deletes them when Mohit decides to.
