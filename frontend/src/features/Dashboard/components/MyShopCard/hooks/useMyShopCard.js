"use client";

import { useEffect, useState } from "react";
import { getMySellerProfile } from "@/lib/sellerApi";

// Loads the seller profile (null = not onboarded) for the dashboard card.
// A load error just falls back to the "start selling" text.
export function useMyShopCard() {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getMySellerProfile()
      .then((res) => !cancelled && setProfile(res?.data || null))
      .catch(() => {})
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  return { profile, isLoading };
}
