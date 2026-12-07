"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight, Lock, ShoppingBag, Sprout } from "lucide-react";

import { Link } from "@/i18n/navigation";
import Input from "@/components/Input/Input";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import FormMessage from "@/components/FormMessage/FormMessage";
import Highlight from "@/features/Home/components/Highlight/Highlight";
import InfoScreen from "@/features/Marketplace/components/InfoScreen/InfoScreen";
import AuthSplit from "../components/AuthSplit/AuthSplit";
import PasswordInput from "../components/PasswordInput/PasswordInput";
import { OCCUPATION_KEYS, STATE_KEYS } from "./data/register.data";
import { useRegister } from "./hooks/useRegister";

import form from "../styles/authForm.module.scss";
import styles from "./Register.module.scss";

// Register page — same layout as login (docs/design/login-v1.md, "Register" section).
const MEMBER_PERKS = ["courses", "shop", "buyers"];
const BUYER_PERKS = ["direct", "request", "noMiddleman"];

export default function Register() {
  const t = useTranslations("register");
  const tStates = useTranslations("states");
  const tOccupations = useTranslations("occupations");
  const tCommon = useTranslations("common");
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || undefined;
  const initialRole = searchParams.get("role") === "BUYER" ? "BUYER" : "SHG_MEMBER";

  const {
    role,
    setRole,
    isBuyer,
    form: values,
    fieldErrors,
    formError,
    isSubmitting,
    isRedirecting,
    handleChange,
    handleValueChange,
    handleSubmit,
  } = useRegister({ redirectTo, initialRole });

  // Checking the session, or already logged in: no form flash before the redirect.
  if (isRedirecting) return <InfoScreen loading text={tCommon("loading")} />;

  const stateOptions = STATE_KEYS.map((key) => ({ value: key, label: tStates(key) }));
  const occupationOptions = OCCUPATION_KEYS.map((key) => ({ value: key, label: tOccupations(key) }));

  const roleCards = [
    { value: "SHG_MEMBER", icon: Sprout, title: t("roles.memberTitle"), text: t("roles.memberText") },
    { value: "BUYER", icon: ShoppingBag, title: t("roles.buyerTitle"), text: t("roles.buyerText") },
  ];

  const side = {
    title: isBuyer ? t("side.buyerTitle") : t("side.memberTitle"),
    perks: isBuyer
      ? BUYER_PERKS.map((key) => t(`side.buyerPerks.${key}`))
      : MEMBER_PERKS.map((key) => t(`side.memberPerks.${key}`)),
    photo: { src: "/images/home/kulhad-making.jpg", alt: t("side.photoAlt") },
  };

  return (
    <AuthSplit side={side} wide>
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
        {/* 0. Who are you? */}
        <fieldset className={styles.roleGroup}>
          <legend className={styles.roleLegend}>{t("roles.label")}</legend>
          <div className={styles.roles} role="radiogroup" aria-label={t("roles.label")}>
            {roleCards.map(({ value, icon: Icon, title, text }) => {
              const selected = role === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`${styles.roleCard} ${selected ? styles.roleCardActive : ""}`}
                  onClick={() => setRole(value)}
                  data-testid={`role-${value}`}
                >
                  <span className={styles.roleIcon} aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <span className={styles.roleTitle}>{title}</span>
                  <span className={styles.roleText}>{text}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <FormMessage type="error" message={formError} />

        <Input
          size="lg"
          name="name"
          label={t("labels.name")}
          placeholder={t("placeholders.name")}
          autoComplete="name"
          required
          value={values.name}
          onChange={handleChange}
          error={fieldErrors.name}
        />

        <Input
          size="lg"
          name="email"
          type="email"
          inputMode="email"
          label={t("labels.email")}
          placeholder={t("placeholders.email")}
          autoComplete="email"
          required
          value={values.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />

        <PasswordInput
          name="password"
          label={t("labels.password")}
          placeholder={t("placeholders.password")}
          autoComplete="new-password"
          required
          value={values.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />

        {/* Phone: required for buyers, optional for SHG members */}
        <Input
          size="lg"
          name="phone"
          type="tel"
          inputMode="numeric"
          prefix="+91"
          label={isBuyer ? t("labels.phone") : t("labels.phoneOptional")}
          placeholder={t("placeholders.phone")}
          autoComplete="tel-national"
          required={isBuyer}
          value={values.phone}
          onChange={handleChange}
          hint={isBuyer ? t("hints.phoneBuyer") : t("hints.phoneMember")}
          error={fieldErrors.phone}
        />

        {!isBuyer && (
          <Input
            size="lg"
            name="shgName"
            label={t("labels.shgName")}
            placeholder={t("placeholders.shgName")}
            required
            value={values.shgName}
            onChange={handleChange}
            error={fieldErrors.shgName}
          />
        )}

        <div className={styles.pair}>
          <Input
            size="lg"
            name="district"
            label={t("labels.district")}
            placeholder={t("placeholders.district")}
            required
            value={values.district}
            onChange={handleChange}
            error={fieldErrors.district}
          />
          <SearchableSelect
            size="lg"
            name="state"
            label={t("labels.state")}
            placeholder={t("placeholders.state")}
            required
            value={values.state}
            onChange={(val) => handleValueChange("state", val)}
            options={stateOptions}
            error={fieldErrors.state}
          />
        </div>

        {!isBuyer && (
          <SearchableSelect
            size="lg"
            name="occupation"
            label={t("labels.occupation")}
            placeholder={t("placeholders.occupation")}
            required
            value={values.occupation}
            onChange={(val) => handleValueChange("occupation", val)}
            options={occupationOptions}
            error={fieldErrors.occupation}
          />
        )}

        <button type="submit" className={form.submit} disabled={isSubmitting}>
          {isSubmitting ? (
            <span className={form.spinner} aria-hidden="true" />
          ) : (
            <>
              {isBuyer ? t("submitLabelBuyer") : t("submitLabel")}
              <ArrowRight size={20} aria-hidden="true" />
            </>
          )}
        </button>

        <p className={form.footerText}>
          {t("footer.text")}{" "}
          <Link href={redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login"} className={form.underlineLink}>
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
