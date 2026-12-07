"use client";

import { useTranslations } from "next-intl";
import { BookOpen, ClipboardList, MessageSquare, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MY_SHOP_PATH } from "@/features/MyShop/data/myShop.data";
import { BOARD_PATH } from "@/features/BuyRequests/data/buyRequests.data";
import styles from "./Shortcuts.module.scss";

export default function Shortcuts({ newMessages, firstCourseId }) {
  const t = useTranslations("dashboard.member.shortcuts");

  const rows = [
    { key: "courses", href: "/courses", icon: BookOpen, tone: styles.indigo, desc: t("courses.desc") },
    {
      key: "messages",
      href: MY_SHOP_PATH,
      icon: MessageSquare,
      tone: styles.marigold,
      desc: newMessages > 0 ? t("messages.desc", { count: newMessages }) : t("messages.none"),
    },
    { key: "board", href: BOARD_PATH, icon: ClipboardList, tone: styles.leaf, desc: t("board.desc") },
    { key: "community", href: "/community", icon: Users, tone: styles.subtle, desc: t("community.desc") },
  ];

  return (
    <aside className={styles.aside} aria-labelledby="shortcuts-title">
      <h2 id="shortcuts-title" className={styles.title}>{t("title")}</h2>
      <nav className={styles.list} aria-labelledby="shortcuts-title">
        {rows.map(({ key, href, icon: Icon, tone, desc }) => (
          <Link key={key} href={href} className={styles.row}>
            <span className={`${styles.icon} ${tone}`} aria-hidden="true">
              <Icon size={20} />
            </span>
            <span className={styles.rowText}>
              <span className={styles.rowTitle}>{t(`${key}.title`)}</span>
              <span className={styles.rowDesc}>{desc}</span>
            </span>
            <span className={styles.arrow} aria-hidden="true">→</span>
          </Link>
        ))}
      </nav>

      <div className={styles.help}>
        <h3 className={styles.helpTitle}>{t("help.title")}</h3>
        <p className={styles.helpText}>{t("help.text")}</p>
        <Link href={firstCourseId ? `/courses/${firstCourseId}` : "/courses"} className={styles.helpBtn}>
          {t("help.cta")}
        </Link>
      </div>
    </aside>
  );
}
