import { apiFetch } from "@/lib/api";

// Courses the logged-in SHG member is enrolled in → { data: { enrollments: [{ courseId, title, ... }] } }
export function listMyEnrollments() {
  return apiFetch("/api/users/me/enrollments", { method: "GET" });
}

// First lesson's thumbnail, else YouTube's own thumbnail for its video.
export function thumbnailOf(course) {
  const lesson = [...(course?.lessons || [])].sort((a, b) => a.order - b.order)[0];
  if (!lesson) return null;
  return lesson.thumbnailUrl || (lesson.videoId ? `https://i.ytimg.com/vi/${lesson.videoId}/hqdefault.jpg` : null);
}
