# Admin courses list simplification verification

The admin course list now renders course-summary cards only. Inline lesson rendering, lesson forms, lesson editing, lesson deletion, and the inline course-edit flow were removed from the list page. Course creation remains on the list page and routes to the created course’s detail page after success.

`CourseForm` already supplies `response.data` to its `onSuccess` callback; the list page uses that created course object’s `id` to route to `/admin/courses/:id`.

## Live browser checks

The following checks were performed in a local Chrome session against the running application, signed in as the configured admin user.

1. **PASS** — Loaded `/en/admin/courses`. Four course cards were visible; every card had only **Manage** and **Delete** buttons, with its title, translated category, and lesson count. No inline lesson title text, Edit button, or lesson form appeared in the list.
2. **PASS** — Typed `Pottery` in the search box. The list updated live to one matching card: `Pottery Business`.
3. **PASS** — Selected `Pottery` from the category filter. The list narrowed to one card, whose visible category was `Pottery`.
4. **PASS** — With the `Pottery` category still selected, changed the search text to `Business`. The list still contained only `Pottery Business`, confirming both filters apply together.
5. **PASS** — Clicked **Manage** for `Pottery Business`. The browser navigated to `/en/admin/courses/8`, which rendered the `Pottery Business` title, description, category, and its lesson detail.
6. **PASS** — Created the real course `Automated List Redirect Course` from the list-page form. The browser redirected to `/en/admin/courses/10`, where the new course’s own title, description, category, and empty lesson state rendered.
7. **PASS** — Loaded `/hi/admin/courses`. The search placeholder rendered as `पाठ्यक्रम खोजें`, the category filter as `सभी श्रेणियाँ`, and Manage as `प्रबंधित करें`; no `MISSING_MESSAGE` text appeared.

Conventional commit message:

```
refactor(admin-courses): simplify course list management
```
