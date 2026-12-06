"use client";

import { useTranslations } from "next-intl";
import Input from "@/components/Input/Input";
import Button from "@/components/Button/Button";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { STATE_KEYS } from "@/features/Auth/Register/data/register.data";
import ToggleSwitch from "../ToggleSwitch/ToggleSwitch";
import ApiErrorMessage from "../ApiErrorMessage/ApiErrorMessage";
import { SHOP_LIMITS } from "../../data/myShop.data";
import { useShopForm } from "./hooks/useShopForm";
import styles from "./ShopForm.module.scss";

// Used for onboarding (mode="create") and "Edit shop details" (mode="edit").
export default function ShopForm({ mode, profile, user, onSaved, onCancel }) {
  const t = useTranslations("myShop.shopForm");
  const tOnboarding = useTranslations("myShop.onboarding");
  const tStates = useTranslations("states");
  const { values, setField, fieldErrors, apiError, isSaving, handleSubmit } = useShopForm({
    mode,
    profile,
    user,
    onSaved,
    t,
  });

  const stateOptions = STATE_KEYS.map((key) => ({ value: key, label: tStates(key) }));
  const isCreate = mode === "create";

  let submitText = isCreate ? tOnboarding("submit") : t("save");
  if (isSaving) submitText = isCreate ? tOnboarding("saving") : t("saving");

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Input
        label={t("shopName")}
        name="shopName"
        value={values.shopName}
        onChange={(e) => setField("shopName", e.target.value)}
        placeholder={t("shopNamePlaceholder")}
        maxLength={SHOP_LIMITS.shopNameMax}
        error={fieldErrors.shopName}
        required
      />

      <Input
        label={t("whatsapp")}
        name="whatsappNumber"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        prefix="+91"
        value={values.whatsappNumber}
        onChange={(e) => setField("whatsappNumber", e.target.value)}
        placeholder={t("whatsappPlaceholder")}
        hint={t("whatsappHint")}
        error={fieldErrors.whatsappNumber}
        required
      />

      <div className={styles.field}>
        <label htmlFor="bio" className={styles.label}>
          {t("bio")}
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          className={`${styles.textarea} ${fieldErrors.bio ? styles.textareaError : ""}`}
          value={values.bio}
          maxLength={SHOP_LIMITS.bioMax}
          placeholder={t("bioPlaceholder")}
          onChange={(e) => setField("bio", e.target.value)}
        />
        <span className={styles.counter}>
          {t("charCount", { count: values.bio.length, max: SHOP_LIMITS.bioMax })}
        </span>
        {fieldErrors.bio && <span className={styles.error}>{fieldErrors.bio}</span>}
      </div>

      <ToggleSwitch
        name="showPhone"
        label={t("showPhone")}
        help={t("showPhoneHelp")}
        checked={values.showPhone}
        onChange={(checked) => setField("showPhone", checked)}
      />

      <div className={styles.row}>
        <Input
          label={t("district")}
          name="district"
          value={values.district}
          onChange={(e) => setField("district", e.target.value)}
          placeholder={t("districtPlaceholder")}
          maxLength={SHOP_LIMITS.districtMax}
          error={fieldErrors.district}
          required
        />
        <SearchableSelect
          name="state"
          label={t("state")}
          placeholder={t("statePlaceholder")}
          value={values.state}
          onChange={(value) => setField("state", value)}
          options={stateOptions}
          error={fieldErrors.state}
          required
        />
      </div>

      <ApiErrorMessage error={apiError} />

      <div className={styles.actions}>
        <Button type="submit" disabled={isSaving} fullWidth>
          {submitText}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={isSaving} fullWidth>
            {t("cancel")}
          </Button>
        )}
      </div>
    </form>
  );
}
