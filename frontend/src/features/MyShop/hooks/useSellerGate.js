"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";
import { getMySellerProfile } from "@/lib/sellerApi";

// Shared by every /my-shop page. Resolves to one of:
// "loading" | "notMember" | "error" | "noProfile" | "ready".
// Not logged in → redirects to /login?redirect=<returnPath>.
export function useSellerGate(returnPath) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileState, setProfileState] = useState("loading"); // loading | done | error
  const [reloadKey, setReloadKey] = useState(0);

  const isMember = user?.role === "SHG_MEMBER";

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      // Paths here are fixed app paths (no "&" or "?"), so no encoding is needed.
      router.replace(`/login?redirect=${returnPath}`);
      return;
    }
    if (!isMember) return;

    let cancelled = false;
    getMySellerProfile()
      .then((res) => {
        if (cancelled) return;
        setProfile(res?.data || null);
        setProfileState("done");
      })
      .catch(() => !cancelled && setProfileState("error"));
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, isMember, router, returnPath, reloadKey]);

  function reloadProfile() {
    setProfileState("loading");
    setReloadKey((k) => k + 1);
  }

  let status;
  if (authLoading || !user) status = "loading";
  else if (!isMember) status = "notMember";
  else if (profileState === "loading") status = "loading";
  else if (profileState === "error") status = "error";
  else status = profile ? "ready" : "noProfile";

  return { status, user, profile, setProfile, reloadProfile };
}
