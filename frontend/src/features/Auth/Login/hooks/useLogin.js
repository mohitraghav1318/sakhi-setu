"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { translateApiMessage } from "@/lib/translateApiError";
import { loginUser } from "@/lib/authApi";
import { useAuth } from "@/context/AuthContext";
import { landingPath } from "../../data/landing";

const initialForm = { email: "", password: "" };

export function useLogin({ redirectTo } = {}) {
  const router = useRouter();
  const { user, isLoading, refreshUser } = useAuth();
  const t = useTranslations("login");
  const tApi = useTranslations("apiErrors");
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Already logged in (on page load, or right after a successful submit) →
  // leave the auth page. replace() keeps /login out of the back history.
  const isRedirecting = isLoading || !!user;
  useEffect(() => {
    if (!isLoading && user) router.replace(landingPath(user, redirectTo));
  }, [isLoading, user, router, redirectTo]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function validate() {
    const errors = {};
    if (!form.email.trim()) errors.email = t("errors.emailRequired");
    if (!form.password) errors.password = t("errors.passwordRequired");
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      await loginUser(form);
      // The effect above redirects once `user` is set. If /me fails, the cookie
      // is set but the account did not load: say so instead of a silent form.
      const me = await refreshUser();
      if (!me) setFormError(t("errors.sessionFailed"));
    } catch (err) {
      setFormError(translateApiMessage(err.message, tApi));
    } finally {
      setIsSubmitting(false);
    }
  }

  return { form, fieldErrors, formError, isSubmitting, isRedirecting, handleChange, handleSubmit };
}
