# Admin course detail endpoint verification

Implemented `getCourseById` in `Backend/src/controllers/course.controller.js` and registered `GET /api/courses/:courseId` in `Backend/src/routes/course.routes.js`.

The Prisma schema defines the lesson ordering field as `Lesson.order`. The endpoint uses `prisma.course.findUnique` with `include.lessons.orderBy: { order: "asc" }`.

Route-order check: `router.get("/:courseId", getCourseById)` is registered after the root list route and before all nested course routes. It does not collide with routes such as `/:courseId/enroll`: Express route matching requires the full route path, so a one-segment `/:courseId` handler does not match `/9/enroll`.

Response-contract note: the existing `listCourses` implementation returns `{ "success": true, "data": ... }`, rather than `{ "status": "success", "data": ... }`. The new endpoint preserves the existing list endpoint’s actual response shape.

## Live verification

The following commands were executed against the running backend at `http://localhost:5000`. Outputs below are verbatim, including HTTP status headers.

### 1. Existing course: `curl -sS -i --max-time 10 http://localhost:5000/api/courses/9`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:3000
Vary: Origin
Access-Control-Allow-Credentials: true
Content-Type: application/json; charset=utf-8
Content-Length: 860
ETag: W/"35c-LulEeRj0gf++1a3BjJYJjSGzxgM"
Date: Sun, 13 Sep 2026 12:33:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"success":true,"data":{"id":9,"title":"CRAFT CLASSES","description":"CRAFT CLASSES","category":"HANDICRAFTS","createdBy":8,"createdAt":"2026-09-13T08:15:57.004Z","lessons":[{"id":11,"courseId":9,"title":"lesson no 1","order":1,"youtubeUrl":"https://youtu.be/LZZml3FrEaY","videoId":"LZZml3FrEaY","thumbnailUrl":"https://i.ytimg.com/vi/LZZml3FrEaY/hqdefault.jpg","createdAt":"2026-09-13T08:16:12.369Z"},{"id":12,"courseId":9,"title":"lesson no 2","order":2,"youtubeUrl":"https://youtu.be/PNah_pN8Bp8","videoId":"PNah_pN8Bp8","thumbnailUrl":"https://i.ytimg.com/vi/PNah_pN8Bp8/hqdefault.jpg","createdAt":"2026-09-13T08:16:24.239Z"},{"id":13,"courseId":9,"title":"lesson no 3","order":3,"youtubeUrl":"https://youtu.be/PC0lHs8Qko8","videoId":"PC0lHs8Qko8","thumbnailUrl":"https://i.ytimg.com/vi/PC0lHs8Qko8/hqdefault.jpg","createdAt":"2026-09-13T08:16:45.160Z"}]}}
```

### 2. Missing course: `curl -sS -i --max-time 10 http://localhost:5000/api/courses/999999999`

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:3000
Vary: Origin
Access-Control-Allow-Credentials: true
Content-Type: application/json; charset=utf-8
Content-Length: 59
ETag: W/"3b-M65mDYuw9jPX8uID2Yrlv6hz3eU"
Date: Sun, 13 Sep 2026 12:33:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"success":false,"message":"Course not found.","errors":[]}
```

### 3. Existing list endpoint regression check: `curl -sS -i --max-time 10 http://localhost:5000/api/courses`

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:3000
Vary: Origin
Access-Control-Allow-Credentials: true
Content-Type: application/json; charset=utf-8
Content-Length: 2546
ETag: W/"9f2-4A4O8yv/mQLjA6jyv0g9Cs+qm6Y"
Date: Sun, 13 Sep 2026 12:33:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"success":true,"data":[{"id":9,"title":"CRAFT CLASSES","description":"CRAFT CLASSES","category":"HANDICRAFTS","createdBy":8,"createdAt":"2026-09-13T08:15:57.004Z","lessons":[{"id":11,"courseId":9,"title":"lesson no 1","order":1,"youtubeUrl":"https://youtu.be/LZZml3FrEaY","videoId":"LZZml3FrEaY","thumbnailUrl":"https://i.ytimg.com/vi/LZZml3FrEaY/hqdefault.jpg","createdAt":"2026-09-13T08:16:12.369Z"},{"id":12,"courseId":9,"title":"lesson no 2","order":2,"youtubeUrl":"https://youtu.be/PNah_pN8Bp8","videoId":"PNah_pN8Bp8","thumbnailUrl":"https://i.ytimg.com/vi/PNah_pN8Bp8/hqdefault.jpg","createdAt":"2026-09-13T08:16:24.239Z"},{"id":13,"courseId":9,"title":"lesson no 3","order":3,"youtubeUrl":"https://youtu.be/PC0lHs8Qko8","videoId":"PC0lHs8Qko8","thumbnailUrl":"https://i.ytimg.com/vi/PC0lHs8Qko8/hqdefault.jpg","createdAt":"2026-09-13T08:16:45.160Z"}]},{"id":8,"title":"Pottery Business","description":"How to start pottery business?","category":"POTTERY","createdBy":8,"createdAt":"2026-09-13T08:14:43.991Z","lessons":[{"id":10,"courseId":8,"title":"lesson no 1","order":1,"youtubeUrl":"https://youtu.be/GKhbMuQGNsA","videoId":"GKhbMuQGNsA","thumbnailUrl":"https://i.ytimg.com/vi/GKhbMuQGNsA/hqdefault.jpg","createdAt":"2026-09-13T08:14:58.846Z"}]},{"id":7,"title":"Whatsapp Business For Sales and Growth","description":"How to Use Whatsapp Business For Sales and Growth","category":"TEACHING_TUTORING","createdBy":8,"createdAt":"2026-09-13T08:12:38.653Z","lessons":[{"id":9,"courseId":7,"title":"Lesson 1","order":1,"youtubeUrl":"https://youtu.be/85DOQj0yplI","videoId":"85DOQj0yplI","thumbnailUrl":"https://i.ytimg.com/vi/85DOQj0yplI/hqdefault.jpg","createdAt":"2026-09-13T08:12:55.580Z"}]},{"id":6,"title":"Stitching ","description":"Stitching Course","category":"TAILORING_EMBROIDERY","createdBy":8,"createdAt":"2026-09-13T08:10:06.914Z","lessons":[{"id":6,"courseId":6,"title":"Lesson no 1","order":1,"youtubeUrl":"https://youtu.be/Xsm0ofBs5hk","videoId":"Xsm0ofBs5hk","thumbnailUrl":"https://i.ytimg.com/vi/Xsm0ofBs5hk/hqdefault.jpg","createdAt":"2026-09-13T08:10:48.695Z"},{"id":7,"courseId":6,"title":"Lesson no 2","order":2,"youtubeUrl":"https://youtu.be/hDjRFymXYPY","videoId":"hDjRFymXYPY","thumbnailUrl":"https://i.ytimg.com/vi/hDjRFymXYPY/hqdefault.jpg","createdAt":"2026-09-13T08:11:05.064Z"},{"id":8,"courseId":6,"title":"Lesson no 3","order":3,"youtubeUrl":"https://youtu.be/_ZTq3bKMp4A","videoId":"_ZTq3bKMp4A","thumbnailUrl":"https://i.ytimg.com/vi/_ZTq3bKMp4A/hqdefault.jpg","createdAt":"2026-09-13T08:11:26.159Z"}]}]}
```

All three live requests completed: the detail endpoint returned the selected course and its ascending lesson sequence, the nonexistent ID returned HTTP 404 with the standard error body, and the list endpoint returned HTTP 200 with its existing response body.

Conventional commit message:

```
feat(courses): add single-course detail endpoint
```
