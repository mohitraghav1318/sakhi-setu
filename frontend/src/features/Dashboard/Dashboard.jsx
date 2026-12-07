"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  BookOpen,
  Users,
  Pencil,
  ArrowRight,
  RefreshCw,
  TrendingUp,
  BarChart2,
  Settings,
  Store,
} from "lucide-react";
import EditProfileForm from "./components/EditProfileForm/EditProfileForm";
import AdminMarketStats from "./components/AdminMarketStats/AdminMarketStats";
import BuyerOverview from "./components/BuyerOverview/BuyerOverview";
import MemberDashboard from "./components/Member/MemberDashboard";
import { useDashboard } from "./hooks/useDashboard";
import { useAdminStats } from "@/features/AdminCourses/hooks/useAdminStats";
import styles from "./Dashboard.module.scss";

export default function Dashboard() {
  const { user, isLoading, error, refreshUser, setUser } = useDashboard();
  const {
    stats,
    isLoading: statsLoading,
    error: statsError,
  } = useAdminStats({ enabled: user?.role === "ADMIN" });
  const [isEditing, setIsEditing] = useState(false);

  const isAdmin = user?.role === "ADMIN";
  const isBuyer = user?.role === "BUYER";
  const isMember = user?.role === "SHG_MEMBER";

  const t = useTranslations("dashboard");
  const tBuyer = useTranslations("buyRequests.dashboard");
  const tAdminMarket = useTranslations("adminMarketplace");

  function handleProfileUpdated(updatedUser) {
    setUser(updatedUser);
    setIsEditing(false);
  }

  const userInitials = user?.name ? user.name.slice(0, 2).toUpperCase() : "SH";

  const maxEnrollments = stats?.courses?.length
    ? Math.max(...stats.courses.map((c) => c.enrollmentCount), 1)
    : 1;

  const editModal = isEditing && user && (
    <EditProfileForm
      user={user}
      onSuccess={handleProfileUpdated}
      onCancel={() => setIsEditing(false)}
    />
  );

  // SHG members get the redesigned full-width dashboard (docs/design/dashboard-v1.md).
  if (!isLoading && !error && isMember) {
    return (
      <main className={styles.page}>
        <MemberDashboard user={user} onEditProfile={() => setIsEditing(true)} />
        {editModal}
      </main>
    );
  }

  return (
    <div className={styles.page}>
      <main className={styles.content}>
        {isLoading ? (
          <div className={styles.skeletonContainer} aria-label="Loading dashboard" role="status">
            <div className={styles.skeletonHero} />
            <div className={styles.skeletonGrid}>
              <div className={styles.skeletonCard} />
              <div className={styles.skeletonCard} />
              <div className={styles.skeletonCard} />
              <div className={styles.skeletonCard} />
            </div>
          </div>
        ) : error ? (
          <section className={styles.errorCard} role="alert">
            <div className={styles.errorIconWrapper}>
              <RefreshCw size={24} />
            </div>
            <h2 className={styles.errorTitle}>{t("errorState.title")}</h2>
            <p className={styles.errorDesc}>{t("errorState.description")}</p>
            <button className={styles.retryBtn} onClick={refreshUser}>
              <RefreshCw size={16} aria-hidden="true" /> {t("errorState.retry")}
            </button>
          </section>
        ) : (
          user && (
            <div className={styles.dashboardLayout}>
              {/* Hero Banner Header */}
              <section className={styles.heroCard}>
                <div className={styles.heroBackgroundPattern} aria-hidden="true" />
                <div className={styles.heroMain}>
                  <div className={styles.avatarWrapper}>
                    <div className={styles.avatar}>{userInitials}</div>
                    <span className={styles.onlineBadge} title="Active Online" />
                  </div>
                  <div className={styles.heroInfo}>
                    <div className={styles.statusPill}>
                      <span className={styles.statusDot} />
                      {isAdmin ? "Administrator" : isBuyer ? tBuyer("pill") : t("activeMember")}
                    </div>
                    <h1 className={styles.heroGreeting}>
                      {t("welcome", { name: user.name })}
                    </h1>
                    <p className={styles.heroSubtitle}>{isBuyer ? tBuyer("subtitle") : t("subtitle")}</p>
                  </div>
                  <div className={styles.heroActions}>
                    <button
                      className={styles.editProfileBtn}
                      onClick={() => setIsEditing(true)}
                    >
                      <Pencil size={15} aria-hidden="true" />
                      <span>{t("profile.editButton")}</span>
                    </button>
                    {isAdmin && (
                      <Link href="/admin/courses" className={styles.manageCoursesBtn}>
                        <Settings size={15} aria-hidden="true" />
                        <span>Manage Courses</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    )}
                    {isAdmin && (
                      <Link href="/admin/marketplace" className={styles.manageCoursesBtn}>
                        <Store size={15} aria-hidden="true" />
                        <span>{tAdminMarket("nav")}</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </section>

              {/* ── ADMIN PANEL (only for admins) ── */}
              {isAdmin && (
                <section className={styles.adminSection} aria-label="Admin overview">
                  <div className={styles.adminSectionHeader}>
                    <BarChart2 size={20} className={styles.adminSectionIcon} aria-hidden="true" />
                    <h2 className={styles.adminSectionTitle}>Platform Overview</h2>
                  </div>

                  {/* Admin Stat Cards */}
                  {statsLoading ? (
                    <div className={styles.adminStatsGrid}>
                      {[1, 2, 3].map((i) => (
                        <div key={i} className={`${styles.adminStatCard} ${styles.adminStatSkeleton}`} />
                      ))}
                    </div>
                  ) : statsError ? (
                    <p className={styles.adminStatsError}>Could not load stats: {statsError}</p>
                  ) : stats ? (
                    <div className={styles.adminStatsGrid}>
                      {/* Active Courses */}
                      <div className={styles.adminStatCard}>
                        <div className={`${styles.adminStatIcon} ${styles.adminStatIconCourse}`}>
                          <BookOpen size={22} aria-hidden="true" />
                        </div>
                        <div className={styles.adminStatMeta}>
                          <span className={styles.adminStatLabel}>Active Courses</span>
                          <strong className={styles.adminStatValue}>{stats.totalCourses}</strong>
                          <span className={styles.adminStatSub}>currently live</span>
                        </div>
                      </div>

                      {/* Total Enrollments */}
                      <div className={styles.adminStatCard}>
                        <div className={`${styles.adminStatIcon} ${styles.adminStatIconEnroll}`}>
                          <TrendingUp size={22} aria-hidden="true" />
                        </div>
                        <div className={styles.adminStatMeta}>
                          <span className={styles.adminStatLabel}>Total Enrollments</span>
                          <strong className={styles.adminStatValue}>{stats.totalEnrollments}</strong>
                          <span className={styles.adminStatSub}>across all courses</span>
                        </div>
                      </div>

                      {/* Unique Enrolled Users */}
                      <div className={styles.adminStatCard}>
                        <div className={`${styles.adminStatIcon} ${styles.adminStatIconUsers}`}>
                          <Users size={22} aria-hidden="true" />
                        </div>
                        <div className={styles.adminStatMeta}>
                          <span className={styles.adminStatLabel}>Enrolled Users</span>
                          <strong className={styles.adminStatValue}>{stats.totalUniqueEnrolledUsers}</strong>
                          <span className={styles.adminStatSub}>unique learners</span>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Per-course breakdown */}
                  {!statsLoading && !statsError && stats?.courses?.length > 0 && (
                    <div className={styles.breakdownCard}>
                      <h3 className={styles.breakdownTitle}>Enrollment Breakdown by Course</h3>
                      <ul className={styles.breakdownList}>
                        {stats.courses.map((course) => {
                          const pct = Math.round((course.enrollmentCount / maxEnrollments) * 100);
                          return (
                            <li key={course.id} className={styles.breakdownItem}>
                              <div className={styles.breakdownMeta}>
                                <span className={styles.breakdownCourseName}>{course.title}</span>
                                <span className={styles.breakdownCount}>
                                  {course.enrollmentCount}{" "}
                                  {course.enrollmentCount === 1 ? "user" : "users"}
                                </span>
                              </div>
                              <div
                                className={styles.progressBarTrack}
                                aria-label={`${pct}% of max enrollments`}
                                role="progressbar"
                                aria-valuenow={pct}
                                aria-valuemin={0}
                                aria-valuemax={100}
                              >
                                <div
                                  className={styles.progressBarFill}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {/* Admin: marketplace stats row → /admin/marketplace */}
              {isAdmin && <AdminMarketStats />}

              {/* Buyer: phone, location and the My Requests card */}
              {isBuyer && <BuyerOverview user={user} />}

              {/* Edit Profile Modal */}
              {editModal}
            </div>
          )
        )}
      </main>
    </div>
  );
}