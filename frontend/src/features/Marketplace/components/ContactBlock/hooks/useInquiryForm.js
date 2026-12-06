"use client";

import { useState } from "react";
import { sendInquiry } from "@/lib/marketplaceApi";
import { INQUIRY_LIMITS, PHONE_PATTERN, normalizePhone } from "../../../data/marketplace.data";

// Inquiry form state. With `product` the inquiry is about that product,
// otherwise it goes to the shop (`seller.id`). `website` is the honeypot:
// people never see it, so it stays "" and is always sent.
export function useInquiryForm({ seller, product, t }) {
  const [values, setValues] = useState(() => ({
    buyerName: "",
    buyerPhone: "",
    message: product
      ? t("defaultMessageProduct", { title: product.title })
      : t("defaultMessageShop"),
    website: "",
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | sending | sent

  function setField(name, value) {
    const next = name === "buyerPhone" ? normalizePhone(value) : value;
    setValues((prev) => ({ ...prev, [name]: next }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  // Mirrors the backend rules, so a bad form never uses up the 5/hour limit.
  function validate() {
    const errors = {};
    const name = values.buyerName.trim();
    if (name.length < INQUIRY_LIMITS.nameMin || name.length > INQUIRY_LIMITS.nameMax) {
      errors.buyerName = t("errors.name");
    }
    if (!PHONE_PATTERN.test(values.buyerPhone)) errors.buyerPhone = t("errors.phone");
    const message = values.message.trim();
    if (message.length < INQUIRY_LIMITS.messageMin || message.length > INQUIRY_LIMITS.messageMax) {
      errors.message = t("errors.message");
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (status !== "idle") return;
    setApiError(null);

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const body = {
      ...(product ? { productId: product.id } : { sellerId: seller.id }),
      buyerName: values.buyerName.trim(),
      buyerPhone: values.buyerPhone,
      message: values.message.trim(),
      website: values.website,
    };

    setStatus("sending");
    try {
      await sendInquiry(body);
      setStatus("sent");
    } catch (err) {
      if (err.status === 429) setApiError(t("tooMany"));
      else if (err.status === 404) setApiError(t("notAvailable"));
      else setApiError(err);
      setStatus("idle");
    }
  }

  return { values, setField, fieldErrors, apiError, status, handleSubmit };
}
