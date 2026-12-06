"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { createBuyRequest } from "@/lib/buyRequestApi";
import { MINE_PATH, REQUEST_LIMITS as L, isOpenCapError, maxNeededByIso, todayUtcIso } from "../../../data/buyRequests.data";

// Every POST counts toward the 10/hour limit (even a 400), so the form checks
// everything the backend checks before sending.
export function useRequestForm(user) {
  const t = useTranslations("buyRequests.form.errors");
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    quantity: "",
    unit: "PIECE",
    district: user.district || "",
    state: user.state || "",
    neededBy: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function validate() {
    const errors = {};
    const title = form.title.trim();
    const description = form.description.trim();
    const quantity = Number(form.quantity);
    const district = form.district.trim();

    if (title.length < L.titleMin || title.length > L.titleMax) errors.title = t("title");
    if (description.length < L.descriptionMin || description.length > L.descriptionMax) {
      errors.description = t("description");
    }
    if (!form.category) errors.category = t("category");
    if (!/^\d+$/.test(form.quantity.trim()) || quantity < L.quantityMin || quantity > L.quantityMax) {
      errors.quantity = t("quantity");
    }
    if (!form.unit) errors.unit = t("unit");
    if (!district || district.length > L.placeMax) errors.district = t("district");
    if (!form.state) errors.state = t("state");
    if (form.neededBy) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.neededBy)) errors.neededBy = t("neededByInvalid");
      else if (form.neededBy < todayUtcIso()) errors.neededBy = t("neededByPast");
      else if (form.neededBy > maxNeededByIso()) errors.neededBy = t("neededByFar");
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      await createBuyRequest({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        quantity: Number(form.quantity),
        unit: form.unit,
        district: form.district.trim(),
        state: form.state,
        neededBy: form.neededBy || null,
      });
      router.push(`${MINE_PATH}?posted=1`);
    } catch (err) {
      if (err.status === 429) setSubmitError(t("tooMany"));
      else if (isOpenCapError(err)) setSubmitError(t("openCap"));
      else setSubmitError(err);
      setIsSubmitting(false);
    }
  }

  return { form, setField, fieldErrors, submitError, isSubmitting, handleSubmit };
}
