"use client";

import { useTranslations } from "next-intl";
import { Lightbulb } from "lucide-react";
import Input from "@/components/Input/Input";
import Button from "@/components/Button/Button";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import ApiErrorMessage from "@/features/MyShop/components/ApiErrorMessage/ApiErrorMessage";
import { OCCUPATION_KEYS, STATE_KEYS } from "@/features/Auth/Register/data/register.data";
import { UNIT_KEYS } from "@/features/MyShop/data/myShop.data";
import { REQUEST_LIMITS, maxNeededByIso, todayUtcIso } from "../../data/buyRequests.data";
import { useRequestForm } from "./hooks/useRequestForm";
import styles from "./RequestForm.module.scss";

// /buy-requests/new — the buyer says what they need.
export default function RequestForm({ user }) {
  const t = useTranslations("buyRequests.form");
  const tStates = useTranslations("states");
  const tOccupations = useTranslations("occupations");
  const tUnits = useTranslations("units");
  const { form, setField, fieldErrors, submitError, isSubmitting, handleSubmit } = useRequestForm(user);

  const onText = (e) => setField(e.target.name, e.target.value);
  const categoryOptions = OCCUPATION_KEYS.map((key) => ({ value: key, label: tOccupations(key) }));
  const stateOptions = STATE_KEYS.map((key) => ({ value: key, label: tStates(key) }));

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.hint}>
        <Lightbulb size={20} aria-hidden="true" />
        <span>{t("example")}</span>
      </p>

      <Input
        name="title"
        label={t("title")}
        placeholder={t("titlePlaceholder")}
        value={form.title}
        onChange={onText}
        maxLength={REQUEST_LIMITS.titleMax}
        error={fieldErrors.title}
        required
      />

      <div className={styles.field}>
        <label htmlFor="description" className={styles.label}>
          {t("description")}
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          className={`${styles.textarea} ${fieldErrors.description ? styles.textareaError : ""}`}
          placeholder={t("descriptionPlaceholder")}
          value={form.description}
          onChange={onText}
          maxLength={REQUEST_LIMITS.descriptionMax}
          aria-invalid={!!fieldErrors.description}
          aria-describedby="description-count"
        />
        <span id="description-count" className={styles.counter}>
          {t("charCount", { count: form.description.trim().length, max: REQUEST_LIMITS.descriptionMax })}
        </span>
        {fieldErrors.description && <span className={styles.error}>{fieldErrors.description}</span>}
      </div>

      <SearchableSelect
        name="category"
        label={t("category")}
        placeholder={t("categoryPlaceholder")}
        value={form.category}
        onChange={(value) => setField("category", value)}
        options={categoryOptions}
        error={fieldErrors.category}
        required
      />

      <div className={styles.pair}>
        <Input
          name="quantity"
          label={t("quantity")}
          type="number"
          inputMode="numeric"
          min={REQUEST_LIMITS.quantityMin}
          step={1}
          placeholder="200"
          value={form.quantity}
          onChange={onText}
          error={fieldErrors.quantity}
          required
        />
        <div className={styles.field}>
          <label htmlFor="unit" className={styles.label}>
            {t("unit")}
          </label>
          <select id="unit" name="unit" className={styles.select} value={form.unit} onChange={onText}>
            {UNIT_KEYS.map((key) => (
              <option key={key} value={key}>
                {tUnits(key)}
              </option>
            ))}
          </select>
          {fieldErrors.unit && <span className={styles.error}>{fieldErrors.unit}</span>}
        </div>
      </div>

      <div className={styles.pair}>
        <Input
          name="district"
          label={t("district")}
          value={form.district}
          onChange={onText}
          maxLength={REQUEST_LIMITS.placeMax}
          error={fieldErrors.district}
          required
        />
        <SearchableSelect
          name="state"
          label={t("state")}
          placeholder={t("statePlaceholder")}
          value={form.state}
          onChange={(value) => setField("state", value)}
          options={stateOptions}
          error={fieldErrors.state}
          required
        />
      </div>

      <Input
        name="neededBy"
        label={t("neededBy")}
        type="date"
        min={todayUtcIso()}
        max={maxNeededByIso()}
        value={form.neededBy}
        onChange={onText}
        hint={t("neededByHint")}
        error={fieldErrors.neededBy}
      />

      <ApiErrorMessage error={submitError} />

      <Button type="submit" isLoading={isSubmitting} fullWidth>
        {t("submit")}
      </Button>
    </form>
  );
}
