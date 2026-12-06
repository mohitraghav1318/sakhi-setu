"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import FormMessage from "@/components/FormMessage/FormMessage";
import ProductForm from "../ProductForm/ProductForm";
import StatusScreen from "../StatusScreen/StatusScreen";
import { useSellerGate } from "../../hooks/useSellerGate";
import { MY_SHOP_PATH, NEW_PRODUCT_PATH, editProductPath } from "../../data/myShop.data";
import { useProductEditor } from "./hooks/useProductEditor";
import styles from "./ProductEditor.module.scss";

// Page body for /my-shop/products/new (no productId) and
// /my-shop/products/[productId]/edit.
export default function ProductEditor({ productId, photosFailed = false }) {
  const t = useTranslations("myShop.productForm");
  const tShop = useTranslations("myShop");
  const router = useRouter();
  const mode = productId ? "edit" : "create";
  const gate = useSellerGate(productId ? editProductPath(productId) : NEW_PRODUCT_PATH);
  const { product, loadState, loadError, reload } = useProductEditor(productId, gate.status === "ready");

  // No shop yet → onboarding lives on /my-shop.
  useEffect(() => {
    if (gate.status === "noProfile") router.replace(MY_SHOP_PATH);
  }, [gate.status, router]);

  let body;
  if (gate.status === "noProfile") body = <StatusScreen status="loading" />;
  else if (gate.status !== "ready") {
    body = <StatusScreen status={gate.status} onRetry={gate.reloadProfile} />;
  } else if (loadState !== "ready") {
    const errorText = loadError?.status === 404 || loadError?.status === 400 ? t("loadError") : undefined;
    body = <StatusScreen status={loadState} onRetry={errorText ? undefined : reload} errorText={errorText} />;
  } else {
    const isSuspended = gate.profile.status === "SUSPENDED";
    body = (
      <section className={styles.panel}>
        <h1 className={styles.title}>{mode === "create" ? t("newTitle") : t("editTitle")}</h1>
        {photosFailed && <FormMessage type="error" message={t("photosFailed")} />}
        {isSuspended && (
          <div className={styles.suspended} role="status">
            <ShieldAlert size={20} aria-hidden="true" />
            <span>{t("suspended")}</span>
          </div>
        )}
        <ProductForm mode={mode} product={product} user={gate.user} disabled={isSuspended} />
      </section>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href={MY_SHOP_PATH} className={styles.back}>
          <ArrowLeft size={18} aria-hidden="true" />
          {tShop("backToShop")}
        </Link>
        {body}
      </div>
    </main>
  );
}
