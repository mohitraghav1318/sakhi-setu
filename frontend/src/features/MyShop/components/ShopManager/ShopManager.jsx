"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ClipboardList, ExternalLink, MapPin, MessageSquare, Package, PackageOpen, Pencil, Plus, ShieldAlert, Store } from "lucide-react";
import { Link } from "@/i18n/navigation";
import FormMessage from "@/components/FormMessage/FormMessage";
import ShopForm from "../ShopForm/ShopForm";
import ProductCard from "../ProductCard/ProductCard";
import StatusScreen from "../StatusScreen/StatusScreen";
import ApiErrorMessage from "../ApiErrorMessage/ApiErrorMessage";
import Inbox from "../Inbox/Inbox";
import { shopPath } from "@/features/Marketplace/data/marketplace.data";
import { BOARD_PATH } from "@/features/BuyRequests/data/buyRequests.data";
import { NEW_PRODUCT_PATH, countProducts } from "../../data/myShop.data";
import { useShopManager } from "./hooks/useShopManager";
import { useInquiryCount } from "./hooks/useInquiryCount";
import styles from "./ShopManager.module.scss";

export default function ShopManager({ profile, user, onProfileSaved }) {
  const t = useTranslations("myShop.manager");
  const tShopForm = useTranslations("myShop.shopForm");
  const tStates = useTranslations("states");
  const tInbox = useTranslations("marketplace.inbox");
  const tBuy = useTranslations("buyRequests");
  const [isEditingShop, setIsEditingShop] = useState(false);
  const [tab, setTab] = useState("products"); // products | messages
  const newCount = useInquiryCount(profile.newInquiryCount);
  const [savedNotice, setSavedNotice] = useState(false);
  const { products, listState, reload, busyIds, actionError, toggleStatus, toggleStock, removeProduct } =
    useShopManager();

  const isSuspended = profile.status === "SUSPENDED";
  const counts = countProducts(products);
  const stateText = tStates.has(profile.state) ? tStates(profile.state) : profile.state;

  function handleShopSaved(updated) {
    onProfileSaved(updated);
    setIsEditingShop(false);
    setSavedNotice(true);
  }

  if (isEditingShop) {
    return (
      <section className={styles.panel}>
        <h1 className={styles.panelTitle}>{tShopForm("editTitle")}</h1>
        <ShopForm
          mode="edit"
          profile={profile}
          user={user}
          onSaved={handleShopSaved}
          onCancel={() => setIsEditingShop(false)}
        />
      </section>
    );
  }

  return (
    <div className={styles.manager}>
      <header className={styles.header}>
        <div className={styles.headerIcon} aria-hidden="true">
          <Store size={28} />
        </div>
        <div className={styles.headerInfo}>
          <div className={styles.titleRow}>
            <h1 className={styles.shopName}>{profile.shopName}</h1>
            <span className={`${styles.badge} ${isSuspended ? styles.badgeSuspended : styles.badgeActive}`}>
              {t(`status${profile.status}`)}
            </span>
          </div>
          <p className={styles.location}>
            <MapPin size={16} aria-hidden="true" />
            {profile.district}, {stateText}
          </p>
          {listState === "ready" && (
            <p className={styles.counts}>
              {t("counts", { total: counts.total, active: counts.active, hidden: counts.hidden })}
            </p>
          )}
        </div>
        <button
          type="button"
          className={styles.editShopBtn}
          onClick={() => {
            setSavedNotice(false);
            setIsEditingShop(true);
          }}
          disabled={isSuspended}
        >
          <Pencil size={16} aria-hidden="true" />
          {t("editShop")}
        </button>
        <Link href={shopPath(profile.id)} className={styles.publicLink}>
          <ExternalLink size={16} aria-hidden="true" />
          {tInbox("viewPublicShop")}
        </Link>
        <Link href={BOARD_PATH} className={styles.publicLink}>
          <ClipboardList size={16} aria-hidden="true" />
          {tBuy("shopLink")}
        </Link>
      </header>

      {savedNotice && <FormMessage type="success" message={t("shopSaved")} />}

      {isSuspended && (
        <div className={styles.suspended} role="status">
          <ShieldAlert size={24} aria-hidden="true" />
          <div>
            <strong>{t("suspendedTitle")}</strong>
            <p>{t("suspendedText")}</p>
          </div>
        </div>
      )}

      <div className={styles.tabs} role="tablist">
        <button
          type="button"
          role="tab"
          id="tab-products"
          aria-selected={tab === "products"}
          aria-controls="panel-products"
          className={`${styles.tab} ${tab === "products" ? styles.tabActive : ""}`}
          onClick={() => setTab("products")}
        >
          <Package size={20} aria-hidden="true" />
          {tInbox("tabProducts")}
        </button>
        <button
          type="button"
          role="tab"
          id="tab-messages"
          aria-selected={tab === "messages"}
          aria-controls="panel-messages"
          className={`${styles.tab} ${tab === "messages" ? styles.tabActive : ""}`}
          onClick={() => setTab("messages")}
        >
          <MessageSquare size={20} aria-hidden="true" />
          {tInbox("tabMessages")}
          {newCount.count > 0 && (
            <span className={styles.tabBadge} data-testid="new-inquiry-badge" aria-label={tInbox("newBadge", { count: newCount.count })}>
              {newCount.count}
            </span>
          )}
        </button>
      </div>

      {tab === "products" ? (
        <div role="tabpanel" id="panel-products" aria-labelledby="tab-products" className={styles.tabPanel}>
        {isSuspended ? (
          <span className={`${styles.addBtn} ${styles.addBtnDisabled}`} aria-disabled="true">
            <Plus size={22} aria-hidden="true" />
            {t("addProduct")}
          </span>
        ) : (
          <Link href={NEW_PRODUCT_PATH} className={styles.addBtn}>
            <Plus size={22} aria-hidden="true" />
            {t("addProduct")}
          </Link>
        )}

        <section aria-labelledby="my-products-title" className={styles.productsSection}>
          <h2 id="my-products-title" className={styles.sectionTitle}>
            {t("productsTitle")}
          </h2>

          <ApiErrorMessage error={actionError} />

          {listState === "loading" && <StatusScreen status="loading" />}
          {listState === "error" && <StatusScreen status="error" onRetry={reload} />}

          {listState === "ready" && products.length === 0 && (
            <div className={styles.empty}>
              <div className={styles.emptyIcon} aria-hidden="true">
                <PackageOpen size={44} />
              </div>
              <h3 className={styles.emptyTitle}>{t("emptyTitle")}</h3>
              <p className={styles.emptyText}>{t("emptyText")}</p>
              {!isSuspended && (
                <Link href={NEW_PRODUCT_PATH} className={styles.addBtn}>
                  <Plus size={22} aria-hidden="true" />
                  {t("emptyCta")}
                </Link>
              )}
            </div>
          )}

          {listState === "ready" && products.length > 0 && (
            <ul className={styles.grid}>
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard
                    product={product}
                    disabled={isSuspended}
                    isBusy={busyIds.includes(product.id)}
                    onToggleStatus={toggleStatus}
                    onToggleStock={toggleStock}
                    onDelete={removeProduct}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
        </div>
      ) : (
        <div role="tabpanel" id="panel-messages" aria-labelledby="tab-messages" className={styles.tabPanel}>
          <Inbox profile={profile} onCountAdjust={newCount.adjust} onCountRefresh={newCount.refresh} />
        </div>
      )}
    </div>
  );
}
