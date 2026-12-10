"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { apiErrorText } from "@/lib/translateApiError";
import {
  createProduct,
  deleteProductImage,
  updateProduct,
  uploadProductImages,
} from "@/lib/sellerApi";
import { MY_SHOP_PATH, PRODUCT_LIMITS, UNIT_KEYS, editProductPath } from "../../../data/myShop.data";
import { useImagePicker } from "../../ImagePicker/hooks/useImagePicker";
import { applyDraftToValues, draftPhotoTips, draftPriceRange } from "../../../data/aiDraft";

function initialValues(product, user) {
  return {
    title: product?.title || "",
    description: product?.description || "",
    category: product?.category || user?.occupation || "",
    price: product ? String(product.price) : "",
    unit: product?.unit || "",
    minOrderQty: product ? String(product.minOrderQty) : "1",
    isAvailable: product ? product.isAvailable : true,
  };
}

const isWholeNumber = (value) => /^\d+$/.test(value.trim());

// Create: POST product → POST images (if any) → /my-shop. If only the photos
// fail, go to the new product's edit page with ?photosFailed=1.
// Edit: PATCH fields → POST new images (if any) → /my-shop. Existing images
// are deleted one by one with the × button (DELETE right away).
export function useProductForm({ mode, product, user, t, tImages }) {
  const router = useRouter();
  const tApi = useTranslations("apiErrors");
  const [values, setValues] = useState(() => initialValues(product, user));
  const [existingImages, setExistingImages] = useState(product?.images || []);
  const [deletingImageIds, setDeletingImageIds] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [phase, setPhase] = useState(null); // null | "saving" | "uploading" | "done"
  // AI Listing Assistant: the last applied draft, and the fields it filled
  // that the seller has not edited since (they show an "AI सुझाव" chip).
  const [draft, setDraft] = useState(null);
  const [aiFields, setAiFields] = useState([]);

  const picker = useImagePicker({ existingCount: existingImages.length, t: tImages });

  function setField(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    setAiFields((prev) => (prev.includes(name) ? prev.filter((field) => field !== name) : prev));
  }

  // Fills title/description/category/unit from a draft (non-null fields
  // only). Price is never filled; the range is shown as a hint.
  function applyDraft(nextDraft) {
    // Functional update: the request takes seconds and the seller may have
    // typed in other fields (e.g. price) meanwhile; those edits must survive.
    // Which fields get filled depends only on the draft.
    const { filled } = applyDraftToValues({}, nextDraft);
    setValues((prev) => applyDraftToValues(prev, nextDraft).values);
    setFieldErrors((prev) => {
      const cleared = { ...prev };
      for (const field of filled) cleared[field] = "";
      return cleared;
    });
    setAiFields(filled);
    setDraft(nextDraft);
  }

  function validate() {
    const errors = {};
    const title = values.title.trim();
    const description = values.description.trim();
    const price = Number(values.price);
    if (title.length < PRODUCT_LIMITS.titleMin || title.length > PRODUCT_LIMITS.titleMax) {
      errors.title = t("errors.title");
    }
    if (description.length < PRODUCT_LIMITS.descriptionMin || description.length > PRODUCT_LIMITS.descriptionMax) {
      errors.description = t("errors.description");
    }
    if (!values.category) errors.category = t("errors.category");
    if (!isWholeNumber(values.price) || price < PRODUCT_LIMITS.priceMin || price > PRODUCT_LIMITS.priceMax) {
      errors.price = t("errors.price");
    }
    if (!values.unit) errors.unit = t("errors.unit");
    if (!isWholeNumber(values.minOrderQty) || Number(values.minOrderQty) < 1) {
      errors.minOrderQty = t("errors.minOrderQty");
    }
    return errors;
  }

  function buildBody() {
    return {
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      price: Number(values.price),
      unit: values.unit,
      minOrderQty: Number(values.minOrderQty),
      isAvailable: values.isAvailable,
      // Only sent when a draft was applied; never false (the flag is not cleared by a manual edit).
      ...(draft && { aiAssisted: true }),
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (phase) return; // already saving
    setApiError(null);

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setPhase("saving");
    let saved;
    try {
      const res = mode === "create" ? await createProduct(buildBody()) : await updateProduct(product.id, buildBody());
      saved = res.data;
    } catch (err) {
      setApiError(err);
      setPhase(null);
      return;
    }

    if (picker.pendingFiles.length > 0) {
      setPhase("uploading");
      try {
        const res = await uploadProductImages(saved.id, picker.pendingFiles);
        setExistingImages(res.data);
        picker.clearPending();
      } catch (err) {
        if (mode === "create") {
          setPhase("done");
          router.push(`${editProductPath(saved.id)}?photosFailed=1`);
        } else {
          setApiError({ message: `${t("photosFailed")} (${apiErrorText(err, tApi)})`, errors: [] });
          setPhase(null);
        }
        return;
      }
    }

    setPhase("done");
    router.push(MY_SHOP_PATH);
  }

  async function deleteExistingImage(image) {
    setApiError(null);
    setDeletingImageIds((prev) => [...prev, image.id]);
    try {
      const res = await deleteProductImage(product.id, image.id);
      setExistingImages(res.data);
    } catch (err) {
      setApiError({ message: `${tImages("deleteFailed")} (${apiErrorText(err, tApi)})`, errors: [] });
    } finally {
      setDeletingImageIds((prev) => prev.filter((id) => id !== image.id));
    }
  }

  return {
    values,
    setField,
    fieldErrors,
    apiError,
    phase,
    isBusy: phase !== null,
    existingImages,
    deletingImageIds,
    deleteExistingImage,
    picker,
    handleSubmit,
    applyDraft,
    draftApplied: draft !== null,
    aiFields,
    priceRange: draftPriceRange(draft),
    draftUnit: UNIT_KEYS.includes(draft?.unit) ? draft.unit : null,
    photoTips: draftPhotoTips(draft),
  };
}
