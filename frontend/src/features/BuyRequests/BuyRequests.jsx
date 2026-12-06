"use client";

import { useTranslations } from "next-intl";
import { ShieldAlert } from "lucide-react";
import { Link } from "@/i18n/navigation";
import InfoScreen from "@/features/Marketplace/components/InfoScreen/InfoScreen";
import Board from "./components/Board/Board";
import MyRequests from "./components/MyRequests/MyRequests";
import RequestForm from "./components/RequestForm/RequestForm";
import { useRoleGate } from "./hooks/useRoleGate";
import { BOARD_PATH, MINE_PATH } from "./data/buyRequests.data";
import styles from "./BuyRequests.module.scss";

const ROLES = {
  board: ["SHG_MEMBER", "ADMIN"],
  mine: ["BUYER"],
  new: ["BUYER"],
};

// One entry for the three /buy-requests pages: login + role gate, then the view.
// view: "board" | "mine" | "new"
export default function BuyRequests({ view }) {
  const t = useTranslations("buyRequests");
  const { status, user } = useRoleGate(ROLES[view]);

  let body;
  if (status === "loading") {
    body = <InfoScreen loading text={t("loading")} />;
  } else if (status === "wrongRole") {
    const isBuyer = user.role === "BUYER";
    body = (
      <InfoScreen
        icon={ShieldAlert}
        title={isBuyer ? t("wrongRole.buyerTitle") : t("wrongRole.memberTitle")}
        text={isBuyer ? t("wrongRole.buyerText") : t("wrongRole.memberText")}
        actionText={isBuyer ? t("wrongRole.buyerLink") : t("wrongRole.memberLink")}
        href={isBuyer ? MINE_PATH : BOARD_PATH}
      />
    );
  } else if (view === "board") {
    body = <Board />;
  } else if (view === "mine") {
    body = <MyRequests />;
  } else {
    body = (
      <>
        <Link href={MINE_PATH} className={styles.back}>
          ← {t("form.back")}
        </Link>
        <header className={styles.header}>
          <h1 className={styles.title}>{t("form.pageTitle")}</h1>
          <p className={styles.intro}>{t("form.intro")}</p>
        </header>
        <RequestForm user={user} />
      </>
    );
  }

  return (
    <main className={styles.page}>
      <div className={`${styles.container} ${view === "new" ? styles.narrow : ""}`}>{body}</div>
    </main>
  );
}
