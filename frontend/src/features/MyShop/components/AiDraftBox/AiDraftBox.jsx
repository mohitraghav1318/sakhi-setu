"use client";

import { useTranslations } from "next-intl";
import { Camera, Sparkles } from "lucide-react";
import Button from "@/components/Button/Button";
import ApiErrorMessage from "../ApiErrorMessage/ApiErrorMessage";
import { AI_DRAFT_LIMITS } from "../../data/myShop.data";
import { useAiDraft } from "./hooks/useAiDraft";
import styles from "./AiDraftBox.module.scss";

// "AI से लिखवाएँ" box above the product form. The seller types a rough line,
// the draft fills the form (see useProductForm.applyDraft), nothing is saved
// here. If AI is down the error shows here and the form keeps working.
// `photoTips` come from the form (the last applied draft).
export default function AiDraftBox({ onDraft, photoTips = [], applied = false, disabled = false }) {
  const t = useTranslations("myShop.aiDraft");
  const ai = useAiDraft({ onDraft, t });
  const locked = disabled || ai.isLoading;

  let buttonText = applied ? t("again") : t("button");
  if (ai.isLoading) buttonText = t("loading");

  return (
    <section className={styles.box} aria-labelledby="ai-draft-title">
      <h2 id="ai-draft-title" className={styles.title}>
        <Sparkles size={18} aria-hidden="true" />
        {t("title")}
      </h2>
      <label htmlFor="aiDraftText" className={styles.help}>
        {t("help")}
      </label>
      <textarea
        id="aiDraftText"
        name="aiDraftText"
        rows={3}
        className={styles.textarea}
        value={ai.text}
        maxLength={AI_DRAFT_LIMITS.textMax}
        placeholder={t("placeholder")}
        onChange={(e) => ai.changeText(e.target.value)}
        disabled={disabled}
      />
      <div className={styles.row}>
        <span className={styles.counter}>
          {ai.text.length} / {AI_DRAFT_LIMITS.textMax}
        </span>
        <Button variant="secondary" onClick={ai.generate} disabled={locked}>
          <Sparkles size={16} aria-hidden="true" />
          {buttonText}
        </Button>
      </div>

      <p className={styles.status} role="status" aria-live="polite">
        {ai.isLoading ? t("loadingHelp") : ""}
      </p>
      <ApiErrorMessage error={ai.error} />

      {applied && (
        <div className={styles.result}>
          <p className={styles.note}>{t("checkNote")}</p>
          {photoTips.length > 0 && (
            <div className={styles.tips}>
              <h3 className={styles.tipsTitle}>
                <Camera size={16} aria-hidden="true" />
                {t("photoTipsTitle")}
              </h3>
              <ul className={styles.tipsList}>
                {photoTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
