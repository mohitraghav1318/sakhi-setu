"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";

// "loading" | "wrongRole" | "ready". Not logged in → /login?redirect=<this page>.
// The role is checked before any API call, so a BUYER never requests the board.
export function useRoleGate(roles) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
  }, [isLoading, user, router, pathname]);

  let status = "ready";
  if (isLoading || !user) status = "loading";
  else if (!roles.includes(user.role)) status = "wrongRole";

  return { status, user };
}
