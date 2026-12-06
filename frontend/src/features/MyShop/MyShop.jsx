"use client";

import { useTranslations } from "next-intl";
import { Store } from "lucide-react";
import ShopForm from "./components/ShopForm/ShopForm";
import ShopManager from "./components/ShopManager/ShopManager";
import StatusScreen from "./components/StatusScreen/StatusScreen";
import { useSellerGate } from "./hooks/useSellerGate";
import { MY_SHOP_PATH } from "./data/myShop.data";
import styles from "./MyShop.module.scss";

// /my-shop: login gate → SHG_MEMBER check → onboarding form or shop manager.
export default function MyShop() {
  const t = useTranslations("myShop.onboarding");
  const { status, user, profile, setProfile, reloadProfile } = useSellerGate(MY_SHOP_PATH);

  let body;
  if (status === "noProfile") {
    body = (
      <section className={styles.onboarding}>
        <div className={styles.intro}>
          <div className={styles.introIcon} aria-hidden="true">
            <Store size={32} />
          </div>
          <span className={styles.eyebrow}>{t("eyebrow")}</span>
          <h1 className={styles.title}>{t("title")}</h1>
          <p className={styles.introText}>{t("intro")}</p>
        </div>
        <ShopForm mode="create" user={user} onSaved={setProfile} />
      </section>
    );
  } else if (status === "ready") {
    body = <ShopManager profile={profile} user={user} onProfileSaved={setProfile} />;
  } else {
    body = <StatusScreen status={status} onRetry={reloadProfile} />;
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>{body}</div>
    </main>
  );
}
