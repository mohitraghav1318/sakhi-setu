"use client";

import WelcomeSection from "./WelcomeSection/WelcomeSection";
import MyCourses from "./MyCourses/MyCourses";
import BuyerNeeds from "./BuyerNeeds/BuyerNeeds";
import Shortcuts from "./Shortcuts/Shortcuts";
import { useShopCard } from "./ShopCard/hooks/useShopCard";
import { useDashboardEnrollments } from "../../hooks/useDashboardEnrollments";
import styles from "./MemberDashboard.module.scss";

// SHG_MEMBER dashboard (docs/design/dashboard-v1.md).
export default function MemberDashboard({ user, onEditProfile }) {
  const { enrollments, isLoading, error } = useDashboardEnrollments(true);
  const shop = useShopCard();
  const firstCourseId = enrollments[0]?.courseId ?? null;

  return (
    <div className={styles.page}>
      <WelcomeSection
        user={user}
        shop={shop}
        hasCourses={!isLoading && enrollments.length > 0}
        onEditProfile={onEditProfile}
      />
      <MyCourses enrollments={enrollments} isLoading={isLoading} hasError={Boolean(error)} />
      <div className={styles.bottomRow}>
        <BuyerNeeds user={user} />
        <Shortcuts newMessages={shop.profile?.newInquiryCount ?? 0} firstCourseId={firstCourseId} />
      </div>
    </div>
  );
}
