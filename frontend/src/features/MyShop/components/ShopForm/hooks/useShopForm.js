"use client";

import { useState } from "react";
import { createSellerProfile, updateSellerProfile } from "@/lib/sellerApi";
import { SHOP_LIMITS, WHATSAPP_PATTERN } from "../../../data/myShop.data";

// Keeps only digits and drops a leading 91 / 0 that people often type,
// so "+91 98765-43210" becomes "9876543210".
function normalizeWhatsapp(value) {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

function initialValues(profile, user) {
  return {
    shopName: profile?.shopName || "",
    whatsappNumber: profile?.whatsappNumber || normalizeWhatsapp(user?.phone || ""),
    bio: profile?.bio || "",
    showPhone: profile ? profile.showPhone : true,
    district: profile?.district || user?.district || "",
    state: profile?.state || user?.state || "",
  };
}

// mode "create" → POST /profile, "edit" → PATCH /profile/me.
export function useShopForm({ mode, profile, user, onSaved, t }) {
  const [values, setValues] = useState(() => initialValues(profile, user));
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  function setField(name, value) {
    const next = name === "whatsappNumber" ? normalizeWhatsapp(value) : value;
    setValues((prev) => ({ ...prev, [name]: next }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function validate() {
    const errors = {};
    const shopName = values.shopName.trim();
    if (shopName.length < SHOP_LIMITS.shopNameMin || shopName.length > SHOP_LIMITS.shopNameMax) {
      errors.shopName = t("errors.shopName");
    }
    if (!WHATSAPP_PATTERN.test(values.whatsappNumber)) errors.whatsappNumber = t("errors.whatsapp");
    if (values.bio.trim().length > SHOP_LIMITS.bioMax) errors.bio = t("errors.bio");
    const district = values.district.trim();
    if (!district || district.length > SHOP_LIMITS.districtMax) errors.district = t("errors.district");
    if (!values.state) errors.state = t("errors.state");
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSaving) return;
    setApiError(null);

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const body = {
      shopName: values.shopName.trim(),
      whatsappNumber: values.whatsappNumber,
      bio: values.bio.trim() || null,
      showPhone: values.showPhone,
      district: values.district.trim(),
      state: values.state,
    };

    setIsSaving(true);
    try {
      const res = mode === "create" ? await createSellerProfile(body) : await updateSellerProfile(body);
      onSaved(res.data);
    } catch (err) {
      setApiError(err);
      setIsSaving(false);
    }
  }

  return { values, setField, fieldErrors, apiError, isSaving, handleSubmit };
}
