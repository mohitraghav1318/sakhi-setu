"use client";

import { useEffect, useState } from "react";
import { listMyEnrollments } from "../data/courses.data";

// IDs of the courses the current user is enrolled in. Empty when not enabled
// (guests, buyers, admins) or while loading.
export function useMyEnrollmentIds(enabled) {
  const [ids, setIds] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let isCurrent = true;

    listMyEnrollments()
      .then((response) => {
        if (isCurrent) setIds((response?.data?.enrollments || []).map((e) => e.courseId));
      })
      .catch(() => {
        if (isCurrent) setIds([]);
      });

    return () => {
      isCurrent = false;
    };
  }, [enabled]);

  return enabled && ids ? ids : [];
}
