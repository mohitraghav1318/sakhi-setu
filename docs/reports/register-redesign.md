# Register page redesign + shared auth layout

## What changed
- New shared pieces:
  - `features/Auth/components/AuthSplit/` — two-column shell (form side + sticky indigo panel with photo, title, perks).
  - `features/Auth/components/PasswordInput/` — `Input size="lg"` + show/hide eye button (labels in `common.json`).
  - `features/Auth/styles/authForm.module.scss` — heading, lead, card, submit, footer link, safe note.
- `components/Input` — opt-in `size="lg"` (56px, 18px text, border-strong) and `trailing` slot. Default unchanged.
- `components/SearchableSelect` — opt-in `size="lg"`. Default unchanged.
- `features/Auth/Login` — refactored onto the shared pieces (same look; "Forgot password?" now sits under the field).
  Signup link now carries `?redirect=` like register does.
- `features/Auth/Register` — rebuilt on `AuthSplit`: tab-style role cards, all fields `lg`, district + state in one row,
  side-panel perks switch with the role. `useRegister` untouched (validation + submit same as before).
- Messages: `register.json` (new heading/lead/side/safeNote; removed `title`, `subheading`),
  `login.json` (eye labels moved out), `common.json` (+ `showPassword`, `hidePassword`) — hi + en.
- `AuthLayout` still used by forgot/reset password — untouched.

## Checks run
- `npx eslint src/features/Auth src/components/Input src/components/SearchableSelect` — only the known
  pre-existing error in `useSearchableSelect.js` (set-state-in-effect); nothing new.
- All 6 touched SCSS files compile with sass. Not tested in browser (Mohit tests).

## To test (Mohit)
1. `/hi/register`, `/en/register`, `/hi/register?role=BUYER` — desktop and < 860px.
2. Switch role: SHG name + occupation hide/show, phone label/hint change, side-panel title + perks change.
3. Empty submit → all field errors; state/occupation dropdowns open, search and select.
4. Create a disposable test user (member and buyer) → redirect works. Never the admin account.
5. Re-check `/login` (refactored) and one other form using `Input` (e.g. Edit Profile) still looks the same.

## Commit
```
feat(auth): redesign register page with shared login-v1 layout

- add AuthSplit shell, PasswordInput and shared authForm styles for auth pages
- add opt-in size="lg" to Input and SearchableSelect, plus Input trailing slot
- rebuild Register on AuthSplit with tab-style role cards and role-based side panel
- refactor Login onto the shared pieces
- update hi/en register, login and common messages; document Register in login-v1.md
```
