"use client";

import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { languages } from "@/components/LanguageSwitcher/data/languages";
import { useLanguageSwitcher } from "@/components/LanguageSwitcher/hooks/useLanguageSwitcher";
import { SUPPORT_EMAIL } from "@/features/Home/data/home.data";
import LogoMark from "@/components/LogoMark/LogoMark";
import styles from "./Footer.module.scss";

const LANG_NAMES = { hi: "हिंदी", en: "English" };

export default function Footer() {
  const t = useTranslations("home.footer");
  const tCommon = useTranslations("common");
  const { locale, switchTo } = useLanguageSwitcher();

  const columns = [
    {
      title: t("colPlatform"),
      links: [
        { href: "/courses", label: t("courses") },
        { href: "/marketplace", label: t("marketplace") },
        { href: "/buy-requests", label: t("buyRequests") },
        { href: "/my-shop", label: t("openShop") },
      ],
    },
    {
      title: t("colAccount"),
      links: [
        { href: "/register", label: t("join") },
        { href: "/login", label: t("login") },
        { href: "/dashboard", label: t("dashboard") },
        { href: "/forgot-password", label: t("forgot") },
      ],
    },
    {
      title: t("colAbout"),
      links: [
        { href: "/#how-to-use", label: t("howTo") },
        { href: "/credits", label: t("credits") },
      ],
    },
  ];

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.brandCol}>
            <Link href="/" className={styles.brand}>
              <LogoMark size={40} variant="onDark" />
              <span className={styles.brandName}>{tCommon("appName")}</span>
            </Link>
            <p className={styles.tagline}>{t("tagline")}</p>
            <div className={styles.lang} role="group" aria-label={t("language")}>
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  className={`${styles.langBtn} ${locale === lang.code ? styles.langBtnActive : ""}`}
                  aria-pressed={locale === lang.code}
                  onClick={() => switchTo(lang.code)}
                >
                  {LANG_NAMES[lang.code] ?? lang.label}
                </button>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.title} className={styles.col} aria-label={col.title}>
              <h2 className={styles.colTitle}>{col.title}</h2>
              {col.links.map((link) => (
                <Link key={link.href} href={link.href} className={styles.link}>
                  {link.label}
                </Link>
              ))}
            </nav>
          ))}

          <div className={styles.help}>
            <h2 className={styles.helpTitle}>{t("helpTitle")}</h2>
            <p>{t("helpText")}</p>
            {SUPPORT_EMAIL && (
              <a href={`mailto:${SUPPORT_EMAIL}`} className={styles.helpBtn}>
                <Mail size={18} aria-hidden="true" />
                {SUPPORT_EMAIL}
              </a>
            )}
          </div>
        </div>

        <div className={styles.bottom}>
          <span>
            © {new Date().getFullYear()} {tCommon("appName")} · {t("made")}
          </span>
          <Link href="/credits" className={styles.link}>
            {t("credits")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
