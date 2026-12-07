"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { registerUser } from "@/lib/authApi";
import { useAuth } from "@/context/AuthContext";
import { PHONE_PATTERN, normalizePhone } from "@/features/Marketplace/data/marketplace.data";
import { landingPath } from "../../data/landing";
import { apiErrorText } from "@/lib/translateApiError";

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  shgName: "",
  district: "",
  state: "",
  occupation: "",
};

// role: "SHG_MEMBER" | "BUYER". Validation mirrors the backend per role
// (Phase 4a report, POST /api/auth/register).
export function useRegister({ redirectTo, initialRole = "SHG_MEMBER" } = {}) {
  const router = useRouter();
  const { user, isLoading, refreshUser } = useAuth();
  const tErrors = useTranslations("register.errors");
  const tApi = useTranslations("apiErrors");
  const [role, setRoleState] = useState(initialRole);
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Already logged in (on page load, or right after a successful submit) →
  // leave the auth page. replace() keeps /register out of the back history.
  const isRedirecting = isLoading || !!user;
  useEffect(() => {
    if (!isLoading && user) router.replace(landingPath(user, redirectTo));
  }, [isLoading, user, router, redirectTo]);

  const isBuyer = role === "BUYER";

  function setRole(next) {
    setRoleState(next);
    setFieldErrors({});
    setFormError("");
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === "phone" ? normalizePhone(value) : value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function handleValueChange(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function validate() {
    const errors = {};

    if (!form.name.trim()) {
      errors.name = tErrors("nameRequired");
    } else if (form.name.trim().length < 2) {
      errors.name = tErrors("nameMinLength");
    }

    if (!form.email.trim()) {
      errors.email = tErrors("emailRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = tErrors("emailInvalid");
    }

    if (!form.password) {
      errors.password = tErrors("passwordRequired");
    } else if (form.password.length < 8) {
      errors.password = tErrors("passwordMinLength");
    }

    if (!form.phone) {
      if (isBuyer) errors.phone = tErrors("phoneRequired");
    } else if (!PHONE_PATTERN.test(form.phone)) {
      errors.phone = tErrors("phoneInvalid");
    }

    if (!isBuyer) {
      if (!form.shgName.trim()) {
        errors.shgName = tErrors("shgNameRequired");
      } else if (form.shgName.trim().length < 2) {
        errors.shgName = tErrors("shgNameMinLength");
      }
      if (!form.occupation.trim()) {
        errors.occupation = tErrors("occupationRequired");
      }
    }

    if (!form.district.trim()) {
      errors.district = tErrors("districtRequired");
    }

    if (!form.state.trim()) {
      errors.state = tErrors("stateRequired");
    }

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
      await registerUser({ ...form, role });
      // The effect above redirects once `user` is set. If /me fails, the cookie
      // is set but the account did not load: say so instead of a silent form.
      const me = await refreshUser();
      if (!me) setFormError(tErrors("sessionFailed"));
    } catch (err) {
      // A backend validation error lists the problems in `errors`.
      setFormError(apiErrorText(err, tApi) || "Registration failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    role,
    setRole,
    isBuyer,
    form,
    fieldErrors,
    formError,
    isSubmitting,
    isRedirecting,
    handleChange,
    handleValueChange,
    handleSubmit,
  };
}
