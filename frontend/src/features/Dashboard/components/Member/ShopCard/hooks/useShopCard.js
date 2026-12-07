"use client";

import { useEffect, useState } from "react";
import { getMySellerProfile, listMyProducts } from "@/lib/sellerApi";

// Seller profile (null = no shop yet) + the first product photo for the dashboard shop card.
// Load errors fall back to the "open a shop" state; the photo is optional.
export function useShopCard() {
  const [profile, setProfile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await getMySellerProfile();
        const seller = res?.data || null;
        if (cancelled) return;
        setProfile(seller);
        if (seller) {
          const products = await listMyProducts().catch(() => null);
          const withImage = (products?.data || []).find((p) => p.images?.length > 0);
          if (!cancelled) setPhotoUrl(withImage?.images[0]?.url || null);
        }
      } catch {
        // No shop or not reachable: show the "open a shop" card.
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { profile, photoUrl, isLoading };
}
