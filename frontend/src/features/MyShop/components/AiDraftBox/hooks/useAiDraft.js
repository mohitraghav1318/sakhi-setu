"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { createListingDraft } from "@/lib/sellerApi";
import { AI_DRAFT_LIMITS } from "../../../data/myShop.data";

// Text box state + the POST /api/ai/listing-draft call. `onDraft(draft)` is
// called with the server draft; the form decides what to fill. `error` is a
// lib/api.js Error (shown through ApiErrorMessage → translateApiError, which
// also turns the AI window-limit 429 into "X मिनट बाद") or a plain string.
export function useAiDraft({ onDraft, t }) {
  const locale = useLocale();
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle"); // "idle" | "loading" | "done"
  const [error, setError] = useState(null);

  async function generate() {
    if (status === "loading") return;
    const trimmed = text.trim();
    if (trimmed.length < AI_DRAFT_LIMITS.textMin || trimmed.length > AI_DRAFT_LIMITS.textMax) {
      setError(t("errors.length", { min: AI_DRAFT_LIMITS.textMin, max: AI_DRAFT_LIMITS.textMax }));
      return;
    }
    setError(null);
    setStatus("loading");
    try {
      const res = await createListingDraft({ text: trimmed, locale: locale === "en" ? "en" : "hi" });
      onDraft(res.data);
      setStatus("done");
    } catch (err) {
      setError(err);
      setStatus("idle");
    }
  }

  function changeText(value) {
    setText(value);
    if (error) setError(null);
  }

  return { text, changeText, status, error, generate, isLoading: status === "loading" };
}
