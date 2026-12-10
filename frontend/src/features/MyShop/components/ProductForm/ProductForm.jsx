"use client";

import { useTranslations } from "next-intl";
import Input from "@/components/Input/Input";
import Button from "@/components/Button/Button";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { OCCUPATION_KEYS } from "@/features/Auth/Register/data/register.data";
import { Link } from "@/i18n/navigation";
import ToggleSwitch from "../ToggleSwitch/ToggleSwitch";
import ImagePicker from "../ImagePicker/ImagePicker";
import ApiErrorMessage from "../ApiErrorMessage/ApiErrorMessage";
import AiDraftBox from "../AiDraftBox/AiDraftBox";
import AiSuggestionChip from "../AiSuggestionChip/AiSuggestionChip";
import { MY_SHOP_PATH, PRODUCT_LIMITS, UNIT_KEYS } from "../../data/myShop.data";
import { useProductForm } from "./hooks/useProductForm";
import styles from "./ProductForm.module.scss";

// One form for create (mode="create") and edit (mode="edit", product given).
export default function ProductForm({ mode, product, user, disabled = false }) {
  const t = useTranslations("myShop.productForm");
  const tImages = useTranslations("myShop.images");
  const tUnits = useTranslations("units");
  const tOccupations = useTranslations("occupations");
  const tAi = useTranslations("myShop.aiDraft");
  const form = useProductForm({ mode, product, user, t, tImages });
  const { values, setField, fieldErrors, phase, isBusy, picker, aiFields, priceRange } = form;
  const isAi = (field) => aiFields.includes(field);

  let priceHint;
  if (priceRange) {
    priceHint = form.draftUnit
      ? tAi("priceHintUnit", { min: priceRange.min, max: priceRange.max, unit: tUnits(form.draftUnit) })
      : tAi("priceHint", { min: priceRange.min, max: priceRange.max });
  }

  const categoryOptions = OCCUPATION_KEYS.map((key) => ({ value: key, label: tOccupations(key) }));
  const unitOptions = UNIT_KEYS.map((key) => ({ value: key, label: tUnits(key) }));
  const locked = disabled || isBusy;

  let submitText = mode === "create" ? t("submitNew") : t("submitEdit");
  if (phase === "saving" || phase === "done") submitText = t("saving");
  if (phase === "uploading") submitText = t("uploadingPhotos");

  return (
    <form className={styles.form} onSubmit={form.handleSubmit} noValidate>
      <AiDraftBox onDraft={form.applyDraft} applied={form.draftApplied} photoTips={form.photoTips} disabled={locked} />

      <ImagePicker
        existing={form.existingImages}
        pending={picker.pending}
        pickErrors={picker.pickErrors}
        onAddFiles={picker.addFiles}
        onRemovePending={picker.removePending}
        onDeleteExisting={mode === "edit" ? form.deleteExistingImage : undefined}
        deletingImageIds={form.deletingImageIds}
        disabled={locked}
      />

      <AiSuggestionChip show={isAi("title")}>
        <Input
          label={t("title")}
          name="title"
          value={values.title}
          onChange={(e) => setField("title", e.target.value)}
          placeholder={t("titlePlaceholder")}
          maxLength={PRODUCT_LIMITS.titleMax}
          error={fieldErrors.title}
          disabled={disabled}
          required
        />
      </AiSuggestionChip>

      <AiSuggestionChip show={isAi("description")}>
        <div className={styles.field}>
          <label htmlFor="description" className={styles.label}>
            {t("description")}
          </label>
          <textarea
            id="description"
            name="description"
            rows={5}
            className={`${styles.textarea} ${fieldErrors.description ? styles.textareaError : ""}`}
            value={values.description}
            maxLength={PRODUCT_LIMITS.descriptionMax}
            placeholder={t("descriptionPlaceholder")}
            onChange={(e) => setField("description", e.target.value)}
            disabled={disabled}
            aria-invalid={!!fieldErrors.description}
          />
          <span className={styles.counter}>
            {values.description.length} / {PRODUCT_LIMITS.descriptionMax}
          </span>
          {fieldErrors.description && <span className={styles.error}>{fieldErrors.description}</span>}
        </div>
      </AiSuggestionChip>

      <AiSuggestionChip show={isAi("category")}>
        <SearchableSelect
          name="category"
          label={t("category")}
          placeholder={t("categoryPlaceholder")}
          value={values.category}
          onChange={(value) => setField("category", value)}
          options={categoryOptions}
          error={fieldErrors.category}
          disabled={disabled}
          required
        />
      </AiSuggestionChip>

      <div className={styles.row}>
        <Input
          label={t("price")}
          name="price"
          type="text"
          inputMode="numeric"
          prefix="₹"
          value={values.price}
          onChange={(e) => setField("price", e.target.value.replace(/\D/g, ""))}
          placeholder={t("pricePlaceholder")}
          maxLength={7}
          error={fieldErrors.price}
          hint={priceHint}
          disabled={disabled}
          required
        />
        <AiSuggestionChip show={isAi("unit")}>
          <SearchableSelect
            name="unit"
            label={t("unit")}
            placeholder={t("unitPlaceholder")}
            value={values.unit}
            onChange={(value) => setField("unit", value)}
            options={unitOptions}
            error={fieldErrors.unit}
            disabled={disabled}
            required
          />
        </AiSuggestionChip>
      </div>

      <Input
        label={t("minOrderQty")}
        name="minOrderQty"
        type="text"
        inputMode="numeric"
        value={values.minOrderQty}
        onChange={(e) => setField("minOrderQty", e.target.value.replace(/\D/g, ""))}
        maxLength={6}
        error={fieldErrors.minOrderQty}
        disabled={disabled}
        required
      />

      <ToggleSwitch
        name="isAvailable"
        label={t("isAvailable")}
        help={t("isAvailableHelp")}
        checked={values.isAvailable}
        onChange={(checked) => setField("isAvailable", checked)}
        disabled={disabled}
      />

      <ApiErrorMessage error={form.apiError} />

      <div className={styles.actions}>
        <Button type="submit" disabled={locked} fullWidth>
          {submitText}
        </Button>
        <Link href={MY_SHOP_PATH} className={styles.cancel} aria-disabled={isBusy}>
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
