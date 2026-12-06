"use client";

import { useState } from "react";
import { updateProfile } from "@/lib/userApi";

export function useEditProfileForm(user, onSuccess) {
  const [formValues, setFormValues] = useState({
    shgName: user.shgName ?? "",
    district: user.district ?? "",
    state: user.state ?? "",
    occupation: user.occupation ?? "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  function handleChange(fieldName, value) {
    setFormValues((prev) => ({ ...prev, [fieldName]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      // shgName/occupation are optional on the User model (BUYER accounts have
      // none); don't send empty strings, which the API rejects as invalid.
      const payload = { ...formValues };
      if (!payload.shgName) delete payload.shgName;
      if (!payload.occupation) delete payload.occupation;
      const response = await updateProfile(payload);
      onSuccess(response.data);
    } catch (err) {
      setError(err.message || "Could not save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return { formValues, handleChange, handleSubmit, isSaving, error };
}