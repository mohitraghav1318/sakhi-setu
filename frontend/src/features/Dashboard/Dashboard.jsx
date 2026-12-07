"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Pencil, RefreshCw } from "lucide-react";
import EditProfileForm from "./components/EditProfileForm/EditProfileForm";
import BuyerOverview from "./components/BuyerOverview/BuyerOverview";
import MemberDashboard from "./components/Member/MemberDashboard";
import AdminDashboard from "./components/Admin/AdminDashboard";
import { useDashboard } from "./hooks/useDashboard";
import styles from "./Dashboard.module.scss";

// One page, three roles (docs/design/dashboard-v1.md):
// SHG_MEMBER → MemberDashboard, ADMIN → AdminDashboard, BUYER → hero + BuyerOverview.
export default function Dashboard() {
  const { user, isLoading, error, refreshUser, setUser } = useDashboard();
  const [isEditing, setIsEditing] = useState(false);

  const t = useTranslations("dashboard");
  const tBuyer = useTranslations("buyRequests.dashboard");

  function handleProfileUpdated(updatedUser) {
    setUser(updatedUser);
    setIsEditing(false);
  }

  const openEdit = () => setIsEditing(true);
  const editModal = isEditing && user && (
    <EditProfileForm user={user} onSuccess={handleProfileUpdated} onCancel={() => setIsEditing(false)} />
  );

  if (!isLoading && !error && user?.role === "SHG_MEMBER") {
    return (
      <main className={styles.page}>
        <MemberDashboard user={user} onEditProfile={openEdit} />
        {editModal}
      </main>
    );
  }

  if (!isLoading && !error && user?.role === "ADMIN") {
    return (
      <main className={styles.page}>
        <AdminDashboard onEditProfile={openEdit} />
        {editModal}
      </main>
    );
  }

  const userInitials = user?.name ? user.name.slice(0, 2).toUpperCase() : "SH";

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
              {/* BUYER hero (not redesigned yet) */}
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
                      {tBuyer("pill")}
                    </div>
                    <h1 className={styles.heroGreeting}>{t("welcome", { name: user.name })}</h1>
                    <p className={styles.heroSubtitle}>{tBuyer("subtitle")}</p>
                  </div>
                  <div className={styles.heroActions}>
                    <button className={styles.editProfileBtn} onClick={openEdit}>
                      <Pencil size={15} aria-hidden="true" />
                      <span>{t("profile.editButton")}</span>
                    </button>
                  </div>
                </div>
              </section>

              <BuyerOverview user={user} />
              {editModal}
            </div>
          )
        )}
      </main>
    </div>
  );
}
