"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { updateProfile } from "@/lib/userApi";
import { apiErrorText } from "@/lib/translateApiError";
import { PHONE_PATTERN, normalizePhone } from "@/features/Marketplace/data/marketplace.data";

export function useEditProfileForm(user, onSuccess) {
  const tBuyer = useTranslations("buyRequests.dashboard.errors");
  const tApi = useTranslations("apiErrors");
  const isBuyer = user.role === "BUYER";
  const [formValues, setFormValues] = useState(
    isBuyer
      ? {
          name: user.name ?? "",
          phone: user.phone ?? "",
          district: user.district ?? "",
          state: user.state ?? "",
        }
      : {
          shgName: user.shgName ?? "",
          district: user.district ?? "",
          state: user.state ?? "",
          occupation: user.occupation ?? "",
        },
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  function handleChange(fieldName, value) {
    setFormValues((prev) => ({ ...prev, [fieldName]: fieldName === "phone" ? normalizePhone(value) : value }));
    setFieldErrors((prev) => ({ ...prev, [fieldName]: "" }));
  }

  // Buyer rules mirror PATCH /api/users/me (phone is required for a BUYER).
  function validateBuyer() {
    const errors = {};
    if (formValues.name.trim().length < 2) errors.name = tBuyer("name");
    if (!PHONE_PATTERN.test(formValues.phone)) errors.phone = tBuyer("phone");
    if (!formValues.district.trim()) errors.district = tBuyer("district");
    if (!formValues.state) errors.state = tBuyer("state");
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (isBuyer) {
      const errors = validateBuyer();
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
    }

    setIsSaving(true);
    try {
      let payload;
      if (isBuyer) {
        payload = {
          name: formValues.name.trim(),
          phone: formValues.phone,
          district: formValues.district.trim(),
          state: formValues.state,
        };
      } else {
        // shgName/occupation are optional on the User model; don't send empty
        // strings, which the API rejects as invalid.
        payload = { ...formValues };
        if (!payload.shgName) delete payload.shgName;
        if (!payload.occupation) delete payload.occupation;
      }
      const response = await updateProfile(payload);
      onSuccess(response.data);
    } catch (err) {
      setError(
        apiErrorText(err, tApi) || "Could not save changes. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return { isBuyer, formValues, fieldErrors, handleChange, handleSubmit, isSaving, error };
}
