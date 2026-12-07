"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Menu, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";
import { languages } from "@/components/LanguageSwitcher/data/languages";
import { useLanguageSwitcher } from "@/components/LanguageSwitcher/hooks/useLanguageSwitcher";
import LogoMark from "@/components/LogoMark/LogoMark";
import styles from "./Navbar.module.scss";

// Builds the role-aware link list once, so desktop and mobile always match.
function useNavLinks(user) {
  const t = useTranslations("common");
  const tMarket = useTranslations("marketplace");
  const tBuy = useTranslations("buyRequests.nav");
  const tShop = useTranslations("myShop");
  const tAdminMarket = useTranslations("adminMarketplace");
  const role = user?.role;

  const links = [];
  if (!user) links.push({ href: "/", label: t("nav.home"), exact: true });
  if (role !== "BUYER") links.push({ href: "/courses", label: t("courses") });
  links.push({ href: "/marketplace", label: tMarket("nav") });
  if (!user) links.push({ href: "/buy-requests", label: t("nav.buyRequests") });
  if (role === "BUYER") links.push({ href: "/buy-requests/mine", label: tBuy("mine") });
  if (role === "SHG_MEMBER") {
    links.push({ href: "/buy-requests", label: tBuy("board") });
    links.push({ href: "/my-shop", label: tShop("nav") });
  }
  if (role === "ADMIN") {
    links.push({ href: "/admin/courses", label: t("adminPanel") });
    links.push({ href: "/admin/marketplace", label: tAdminMarket("navBadge") });
  }
  return links;
}

function isActive(pathname, link) {
  if (link.exact) return pathname === link.href;
  return pathname === link.href || pathname.startsWith(`${link.href}/`);
}

export default function Navbar() {
  const t = useTranslations("common");
  const { user, isLoading, logout } = useAuth();
  const { locale, switchTo } = useLanguageSwitcher();
  const pathname = usePathname();
  // The menu is "open for this path": changing route closes it without an effect.
  const [menuPath, setMenuPath] = useState(null);
  const isMenuOpen = menuPath === pathname;
  const links = useNavLinks(isLoading ? null : user);
  const otherLang = languages.find((l) => l.code !== locale);

  // Keep the page behind the open mobile menu from scrolling.
  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  const closeMenu = () => setMenuPath(null);

  return (
    <header className={styles.header}>
      <nav className={styles.bar} aria-label={t("nav.main")}>
        <Link href="/" className={styles.brand} onClick={closeMenu}>
          <LogoMark size={40} />
          <span className={styles.brandName}>{t("appName")}</span>
        </Link>

        <div className={styles.links}>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.link} ${isActive(pathname, link) ? styles.linkActive : ""}`}
              aria-current={isActive(pathname, link) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className={styles.actions}>
          <div className={styles.langGroup} role="group" aria-label={t("nav.chooseLanguage")}>
            {languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`${styles.langBtn} ${locale === lang.code ? styles.langBtnActive : ""}`}
                onClick={() => switchTo(lang.code)}
                aria-pressed={locale === lang.code}
              >
                {lang.label}
              </button>
            ))}
          </div>

          {!isLoading &&
            (user ? (
              <>
                <Link href="/dashboard" className={styles.account} title={user.name}>
                  <span className={styles.avatar} aria-hidden="true">
                    {user.name ? user.name.charAt(0).toUpperCase() : "?"}
                  </span>
                  <span className={styles.accountText}>{t("dashboard")}</span>
                </Link>
                <button type="button" className={styles.btnOutline} onClick={logout}>
                  {t("logout")}
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className={styles.btnOutline}>
                  {t("login")}
                </Link>
                <Link href="/register" className={styles.btnJoin}>
                  {t("nav.joinFree")}
                </Link>
              </>
            ))}
        </div>

        <div className={styles.mobileControls}>
          {otherLang && (
            <button
              type="button"
              className={styles.langCompact}
              onClick={() => switchTo(otherLang.code)}
              aria-label={t("nav.chooseLanguage")}
            >
              {otherLang.label}
            </button>
          )}
          <button
            type="button"
            className={styles.burger}
            onClick={() => setMenuPath(isMenuOpen ? null : pathname)}
            aria-label={isMenuOpen ? t("nav.closeMenu") : t("nav.menu")}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
          >
            {isMenuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {isMenuOpen && (
        <div id="mobile-menu" className={styles.mobilePanel}>
          {user && (
            <p className={styles.mobileUser}>
              <span className={styles.avatar} aria-hidden="true">
                {user.name ? user.name.charAt(0).toUpperCase() : "?"}
              </span>
              {user.name}
            </p>
          )}
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.mobileLink} ${isActive(pathname, link) ? styles.mobileLinkActive : ""}`}
              aria-current={isActive(pathname, link) ? "page" : undefined}
              onClick={closeMenu}
            >
              {link.label}
            </Link>
          ))}
          {user && (
            <Link href="/dashboard" className={styles.mobileLink} onClick={closeMenu}>
              {t("dashboard")}
            </Link>
          )}

          {!isLoading && (
            <div className={styles.mobileButtons}>
              {user ? (
                <button
                  type="button"
                  className={styles.btnOutlineBlock}
                  onClick={() => {
                    closeMenu();
                    logout();
                  }}
                >
                  {t("logout")}
                </button>
              ) : (
                <>
                  <Link href="/register" className={styles.btnJoinBlock} onClick={closeMenu}>
                    {t("nav.joinFree")}
                  </Link>
                  <Link href="/login" className={styles.btnOutlineBlock} onClick={closeMenu}>
                    {t("login")}
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
