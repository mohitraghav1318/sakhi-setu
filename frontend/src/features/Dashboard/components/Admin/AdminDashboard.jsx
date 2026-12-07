"use client";

import AdminWelcome from "./AdminWelcome/AdminWelcome";
import CourseOverview from "./CourseOverview/CourseOverview";
import MarketOverview from "./MarketOverview/MarketOverview";
import { useAdminStats } from "@/features/AdminCourses/hooks/useAdminStats";
import { useMarketplaceStats } from "@/features/AdminMarketplace/hooks/useMarketplaceStats";
import styles from "./AdminDashboard.module.scss";

// ADMIN dashboard (docs/design/dashboard-v1.md §5). Both endpoints are ADMIN-only.
export default function AdminDashboard({ onEditProfile }) {
  const courseStats = useAdminStats({ enabled: true });
  const marketStats = useMarketplaceStats({ enabled: true });

  return (
    <div className={styles.page}>
      <AdminWelcome market={marketStats} onEditProfile={onEditProfile} />
      <CourseOverview {...courseStats} />
      <MarketOverview {...marketStats} />
    </div>
  );
}
