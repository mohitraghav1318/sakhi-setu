# Login page redesign (login-v1)

## What changed
- `features/Auth/Login/Login.jsx` — rebuilt to `docs/design/login-v1.md`. No longer uses `AuthLayout`
  (register / forgot / reset still do — untouched). Links now use `@/i18n/navigation` (keeps the locale;
  the old `next/link` dropped it). Added show/hide password button. Reuses `Highlight` from Home.
- `features/Auth/Login/Login.module.scss` — rewritten; tokens only, `$mobile` breakpoint from
  `Home/styles/_home.scss`.
- `features/Auth/Login/hooks/useLogin.js` — validation messages now translated (were hardcoded English).
- `messages/{hi,en}/login.json` — new keys (heading parts, lead, side panel, errors, show/hide password).
  Old keys `title`, `subheading`, `forgotPassword.linkHref`, `footer.linkHref` removed (only Login used them).
- Shared `Button` / `Input` / `AuthLayout` NOT changed, so other auth pages look the same as before.

## Checks run
- `npx eslint src/features/Auth/Login` — no errors.
- Both `login.json` files parse; `Login.module.scss` compiles with sass.
- Not tested in browser (Mohit tests).

## To test (Mohit)
1. `/hi/login` and `/en/login` — desktop and < 860px width.
2. Empty submit → both field errors in the right language.
3. Wrong password → `FormMessage` error; correct login → redirect works (also with `?redirect=`).
4. Eye button toggles password; "पासवर्ड भूल गए?" and signup links keep the locale.

## Commit
```
feat(auth): redesign login page to Sakhi Setu login-v1

- rebuild Login with two-column layout (form + indigo panel) per docs/design/login-v1.md
- add show/hide password toggle with translated aria labels
- translate client-side validation errors in useLogin
- switch auth links to locale-aware i18n Link
- update hi/en login.json copy; add design lock doc
```
