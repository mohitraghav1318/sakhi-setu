# Phase 1b — Cloudinary image upload service

Branch: `feat/marketplace` · Date: 2026-12-06 · Status: **VERIFIED** (all proofs below passed)

## Scope change vs. PLAN.md

PLAN.md's original Phase 1b scope included `imageUploadLimiter` and the two image endpoints, and named the service `cloudinary.service.js` (`uploadBuffer`/`destroy`). Per the Phase 1b brief (reusable pieces only, no throwaway endpoints), this phase ships `upload.service.js` (`uploadImage`/`deleteImage`) and the middleware. The limiter and the endpoints moved to Phase 2 in PLAN.md §2.4/§2.7.

## Changes

| File | Change |
|---|---|
| `Backend/package.json`, `package-lock.json` | `+ "cloudinary": "^2.11.0"` (the only new dependency) |
| `Backend/src/config/cloudinary.js` | New. `isCloudinaryConfigured()` (all 3 env vars present); `getCloudinary()` configures the v2 SDK lazily from env with `secure: true`, so import order vs. `dotenv` doesn't matter. |
| `Backend/src/services/upload.service.js` | New. `uploadImage(buffer, { folder = "lms/products" })` uses `upload_stream` with incoming transformation `{ width: 1200, height: 1200, crop: "limit", quality: "auto" }` and resolves `{ url: secure_url, publicId: public_id }`. Cloudinary errors → `ApiError(502, "Image upload failed. Please try again.")`. `deleteImage(publicId)` logs and returns `null` on failure, never throws. Both throw `ApiError(503, "Image upload is not configured.")` when env is missing. |
| `Backend/src/middleware/uploadImages.js` | New. multer `memoryStorage`, field `images`, max 4 files, 2 MB each, jpg/jpeg/png/webp checked by extension **and** mimetype. Exports `parseImageUpload(req, res)` (promise, like `notes.controller.js`'s `parseUpload`) and `uploadImages` (Express middleware), plus the `MAX_IMAGE_BYTES`/`MAX_IMAGES`/`IMAGE_FIELD` constants. Friendly 400s for type, size and count. |
| `Backend/scripts/testCloudinaryUpload.js` | New. Uploads a hard-coded 1x1 PNG to `lms/test`, prints url and publicId, deletes it, prints the result; exit code 0 only if delete is `ok`. |
| `Backend/src/app.js` | JSON 404 `{ success: false, message: "Route not found" }` for unknown `/api/*`, placed after all routers and before `errorHandler`. |
| `frontend/src/features/Dashboard/components/ProfileCard.jsx` + `.module.scss` | Deleted (dead code). |
| `AGENTS.md` | Cloudinary env vars marked active, test-script command, upload limits/helpers, 404 note. |
| `docs/marketplace/PLAN.md` | Phase 1b rescoped and ticked; endpoints + limiter moved to Phase 2. |

## Runtime proof

### 1. Env vars (presence only, no values)

```
CLOUDINARY_CLOUD_NAME: true
CLOUDINARY_API_KEY: true
CLOUDINARY_API_SECRET: true
```

### 2. `node scripts/testCloudinaryUpload.js`

The cloud name segment of the URL is redacted here as `<cloud_name>`.

```
Uploaded:
  url:      https://res.cloudinary.com/<cloud_name>/image/upload/v1796536857/lms/test/q2t7lzqsxwtpfxetifvx.png
  publicId: lms/test/q2t7lzqsxwtpfxetifvx
Delete result: ok
```

The upload used an https URL and the delete returned `ok`, so the test asset is already cleaned up. Node also printed a `MODULE_TYPELESS_PACKAGE_JSON` warning. It is pre-existing: `Backend/package.json` has no `"type"`, and every script and `server.js` print the same warning.

### 3. Backend boots cleanly

`PORT=5055 node src/server.js`:

```
Server running on port 5055
```

`GET /` → 200, `GET /api/courses` → 200 (existing routers unaffected). The only other output is the existing typeless-module and `pg` sslmode warnings.

### 4. JSON 404

```
$ curl -i http://localhost:5055/api/does-not-exist
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8
...
{"success":false,"message":"Route not found"}
```

### 5. Middleware (temporary Express app in the session scratch dir, deleted afterwards, never in the repo)

The scratch app mounted `uploadImages` + `errorHandler` and was exercised with curl:

```
1) .txt file:
{"success":false,"message":"Unsupported image type. Upload JPG, PNG or WEBP images.","errors":[]}  [400]
2) 3 MB png:
{"success":false,"message":"Image is too large. Maximum size is 2 MB per image.","errors":[]}  [400]
3) 5 pngs:
{"success":false,"message":"Too many images. You can upload at most 4 images.","errors":[]}  [400]
4) .gif:
{"success":false,"message":"Unsupported image type. Upload JPG, PNG or WEBP images.","errors":[]}  [400]
5) png ext, wrong mimetype:
{"success":false,"message":"Unsupported image type. Upload JPG, PNG or WEBP images.","errors":[]}  [400]
6) 1 valid png:
{"success":true,"data":[{"name":"ok.png","mimetype":"image/png","size":70}]}  [200]
7) 4 valid pngs:
{"success":true,"data":[...4 files...]}  [200]
```

### 6. Tests and build

- Backend `node --test "src/**/*.test.js"`: `tests 13, pass 13, fail 0`.
- Frontend `npm run build`: succeeded; all routes compiled (no reference to the deleted `ProfileCard`).
- `grep -rn ProfileCard frontend/src` before deletion found only self-references (the component's own import of its SCSS); after deletion there were no matches.

## Notes for Phase 2

- Use `uploadImages` (or `await parseImageUpload(req, res)`) on `POST /api/products/:productId/images`. The middleware caps one request at 4 files; the endpoint must also check that the product's existing image count plus the new files stays at 4 or fewer.
- Upload files in order and save `{ url, publicId, order }` in `ProductImage`. If the DB write fails after a successful upload, call `deleteImage` on the uploaded `publicId`s.
- Product soft-delete: call `deleteImage` for each image. It never throws.
- Add `imageUploadLimiter` via `buildLimiter` in `rateLimiter.js`.

## Test data

- No DB rows were created. Test user `mkt-test-seller+20261206@example.com` (id 27) was not needed in this phase.
- Cloudinary: one asset in `lms/test`, which was deleted (`ok`). Nothing remains to clean up.
