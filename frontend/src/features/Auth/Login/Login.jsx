"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight, Lock } from "lucide-react";

import { Link } from "@/i18n/navigation";
import Input from "@/components/Input/Input";
import FormMessage from "@/components/FormMessage/FormMessage";
import Highlight from "@/features/Home/components/Highlight/Highlight";
import InfoScreen from "@/features/Marketplace/components/InfoScreen/InfoScreen";
import AuthSplit from "../components/AuthSplit/AuthSplit";
import PasswordInput from "../components/PasswordInput/PasswordInput";
import { useLogin } from "./hooks/useLogin";

import form from "../styles/authForm.module.scss";
import styles from "./Login.module.scss";

// Login page — docs/design/login-v1.md.
const PERKS = ["courses", "shop", "requests"];

export default function Login() {
  const t = useTranslations("login");
  const tCommon = useTranslations("common");
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || undefined;

  const { form: values, fieldErrors, formError, isSubmitting, isRedirecting, handleChange, handleSubmit } = useLogin({ redirectTo });

  // Checking the session, or already logged in: no form flash before the redirect.
  if (isRedirecting) return <InfoScreen loading text={tCommon("loading")} />;

  const side = {
    title: t("side.title"),
    perks: PERKS.map((key) => t(`side.perks.${key}`)),
    photo: { src: "/images/home/hero-embroidery.jpg", alt: t("side.photoAlt") },
    card: { item: t("side.cardItem"), shop: t("side.cardShop") },
  };

  return (
    <AuthSplit side={side}>
      <div className={form.intro}>
        <Highlight
          as="h1"
          className={form.heading}
          before={t("heading.before")}
          highlight={t("heading.highlight")}
          after={t("heading.after")}
        />
        <p className={form.lead}>{t("lead")}</p>
      </div>

      <form className={form.card} onSubmit={handleSubmit} noValidate>
        <FormMessage type="error" message={formError} />

        <Input
          size="lg"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          label={t("labels.email")}
          placeholder={t("placeholders.email")}
          value={values.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />

        <div className={styles.passwordBlock}>
          <PasswordInput
            name="password"
            autoComplete="current-password"
            label={t("labels.password")}
            placeholder={t("placeholders.password")}
            value={values.password}
            onChange={handleChange}
            error={fieldErrors.password}
          />
          <Link href="/forgot-password" className={styles.forgotLink}>
            {t("forgotPassword")}
          </Link>
        </div>

        <button type="submit" className={form.submit} disabled={isSubmitting}>
          {isSubmitting ? (
            <span className={form.spinner} aria-hidden="true" />
          ) : (
            <>
              {t("submitLabel")}
              <ArrowRight size={20} aria-hidden="true" />
            </>
          )}
        </button>

        <p className={form.footerText}>
          {t("footer.text")}{" "}
          <Link href={redirectTo ? `/register?redirect=${encodeURIComponent(redirectTo)}` : "/register"} className={form.underlineLink}>
            {t("footer.linkLabel")}
          </Link>
        </p>
      </form>

      <p className={form.safeNote}>
        <Lock size={18} aria-hidden="true" />
        {t("safeNote")}
      </p>
    </AuthSplit>
  );
}
