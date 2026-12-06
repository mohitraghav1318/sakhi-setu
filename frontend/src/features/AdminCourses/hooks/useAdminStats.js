"use client";

import { useEffect, useState } from "react";
import { getAdminStats } from "@/lib/courseApi";

// `enabled: false` skips the request (the endpoint is ADMIN-only; other roles get 403).
export function useAdminStats({ enabled = true } = {}) {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCurrent = true;

    async function loadStats() {
      if (!enabled) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await getAdminStats();
        if (isCurrent) {
          setStats(response?.data || null);
        }
      } catch (err) {
        if (isCurrent) {
          setError(err.message || "Failed to load stats.");
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadStats();

    return () => {
      isCurrent = false;
    };
  }, [enabled]);

  return { stats, isLoading, error };
}
