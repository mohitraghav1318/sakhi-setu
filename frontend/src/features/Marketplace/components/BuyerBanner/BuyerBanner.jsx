"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, ClipboardList } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";
import { BOARD_PATH, NEW_PATH } from "@/features/BuyRequests/data/buyRequests.data";
import styles from "./BuyerBanner.module.scss";

// Buyer funnel under the marketplace filters.
// Logged out → register as a buyer, then the new-request form. BUYER → the form.
// SHG member → the board instead. Hidden for the admin and while auth loads.
export default function BuyerBanner() {
  const t = useTranslations("buyRequests.banner");
  const { user, isLoading } = useAuth();

  if (isLoading || user?.role === "ADMIN") return null;

  const isMember = user?.role === "SHG_MEMBER";
  let href = NEW_PATH;
  if (!user) href = `/register?role=BUYER&redirect=${encodeURIComponent(NEW_PATH)}`;
  if (isMember) href = BOARD_PATH;

  return (
    <aside className={styles.banner} data-testid="buyer-banner">
      <span className={styles.icon} aria-hidden="true">
        <ClipboardList size={24} />
      </span>
      <span className={styles.text}>
        <strong>{isMember ? t("memberTitle") : t("title")}</strong>
        <span>{isMember ? t("memberText") : t("text")}</span>
      </span>
      <Link href={href} className={styles.cta}>
        {isMember ? t("memberCta") : t("cta")}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </aside>
  );
}
