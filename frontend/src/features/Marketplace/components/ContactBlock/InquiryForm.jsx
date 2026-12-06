"use client";

import { useTranslations } from "next-intl";
import { CheckCircle2, Send } from "lucide-react";
import Input from "@/components/Input/Input";
import Button from "@/components/Button/Button";
import ApiErrorMessage from "@/features/MyShop/components/ApiErrorMessage/ApiErrorMessage";
import { INQUIRY_LIMITS } from "../../data/marketplace.data";
import { useInquiryForm } from "./hooks/useInquiryForm";
import styles from "./ContactBlock.module.scss";

// The "send a message" form. Replaced by a thank-you note once sent.
export default function InquiryForm({ seller, product, heading }) {
  const t = useTranslations("marketplace.contact");
  const { values, setField, fieldErrors, apiError, status, handleSubmit } = useInquiryForm({
    seller,
    product,
    t,
  });

  if (status === "sent") {
    return (
      <div className={styles.success} role="status">
        <CheckCircle2 size={40} aria-hidden="true" />
        <strong className={styles.successTitle}>{t("successTitle")}</strong>
        <p className={styles.successText}>{t("successText")}</p>
      </div>
    );
  }

  const isSending = status === "sending";

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label={heading}>
      <h3 className={styles.formTitle}>{heading}</h3>

      <Input
        label={t("name")}
        name="buyerName"
        value={values.buyerName}
        onChange={(e) => setField("buyerName", e.target.value)}
        placeholder={t("namePlaceholder")}
        autoComplete="name"
        maxLength={INQUIRY_LIMITS.nameMax}
        error={fieldErrors.buyerName}
        required
      />

      <Input
        label={t("phone")}
        name="buyerPhone"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        prefix="+91"
        value={values.buyerPhone}
        onChange={(e) => setField("buyerPhone", e.target.value)}
        placeholder={t("phonePlaceholder")}
        hint={t("phoneHint")}
        error={fieldErrors.buyerPhone}
        required
      />

      <div className={styles.field}>
        <label htmlFor="inquiry-message" className={styles.label}>
          {t("message")}
        </label>
        <textarea
          id="inquiry-message"
          name="message"
          rows={4}
          className={`${styles.textarea} ${fieldErrors.message ? styles.textareaError : ""}`}
          value={values.message}
          maxLength={INQUIRY_LIMITS.messageMax}
          onChange={(e) => setField("message", e.target.value)}
          aria-invalid={!!fieldErrors.message}
          aria-describedby={fieldErrors.message ? "inquiry-message-error" : undefined}
        />
        <span className={styles.counter}>
          {t("charCount", { count: values.message.length, max: INQUIRY_LIMITS.messageMax })}
        </span>
        {fieldErrors.message && (
          <span id="inquiry-message-error" className={styles.error}>
            {fieldErrors.message}
          </span>
        )}
      </div>

      {/* Honeypot: off-screen (not display:none) so bots fill it and people never see it. */}
      <div className={styles.offscreen} aria-hidden="true">
        <label htmlFor="inquiry-website">{t("honeypot")}</label>
        <input
          id="inquiry-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={values.website}
          onChange={(e) => setField("website", e.target.value)}
        />
      </div>

      <ApiErrorMessage error={apiError} />

      <Button type="submit" disabled={isSending} fullWidth>
        <Send size={18} aria-hidden="true" />
        {isSending ? t("sending") : t("send")}
      </Button>
    </form>
  );
}
