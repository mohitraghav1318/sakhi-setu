"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, Clock, MapPin, MessageCircle, Phone, User } from "lucide-react";
import { telUrl, whatsappUrl } from "@/features/Marketplace/data/marketplace.data";
import { relativeTime } from "@/features/MyShop/data/myShop.data";
import { formatNeededBy } from "../../data/buyRequests.data";
import styles from "./Board.module.scss";

// Descriptions longer than this get a "Read more" toggle.
const CLAMP_AT = 160;

export default function RequestCard({ request, now }) {
  const t = useTranslations("buyRequests");
  const tUnits = useTranslations("units");
  const tStates = useTranslations("states");
  const tOccupations = useTranslations("occupations");
  const locale = useLocale();
  const [expanded, setExpanded] = useState(false);

  const phone = request.buyer?.phone;
  const stateText = tStates.has(request.state) ? tStates(request.state) : request.state;
  const long = request.description.length > CLAMP_AT;

  return (
    <article className={styles.card} data-testid="board-card">
      <div className={styles.cardTop}>
        <span className={styles.chip}>{tOccupations(request.category)}</span>
        <span className={styles.time}>
          <Clock size={14} aria-hidden="true" />
          {relativeTime(request.createdAt, now, locale)}
        </span>
      </div>
      <h2 className={styles.cardTitle}>{request.title}</h2>
      <p className={styles.qty}>{t("quantity", { qty: request.quantity, unit: tUnits(request.unit) })}</p>
      <p className={styles.meta}>
        <MapPin size={16} aria-hidden="true" />
        {request.district}, {stateText}
      </p>
      <p className={styles.meta}>
        <CalendarDays size={16} aria-hidden="true" />
        {request.neededBy ? t("neededBy", { date: formatNeededBy(request.neededBy, locale) }) : t("noDeadline")}
      </p>
      <p id={`desc-${request.id}`} className={`${styles.desc} ${long && !expanded ? styles.clamped : ""}`}>
        {request.description}
      </p>
      {long && (
        <button
          type="button"
          className={styles.more}
          aria-expanded={expanded}
          aria-controls={`desc-${request.id}`}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? t("board.readLess") : t("board.readMore")}
        </button>
      )}

      <div className={styles.buyer}>
        <User size={18} aria-hidden="true" />
        <span>
          <span className={styles.buyerLabel}>{t("board.buyer")}</span> <strong>{request.buyer?.name}</strong>
        </span>
      </div>
      {phone ? (
        <div className={styles.contact}>
          <a
            href={whatsappUrl(phone, t("board.waText", { title: request.title }))}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.btn} ${styles.whatsapp}`}
            data-testid="board-whatsapp"
          >
            <MessageCircle size={20} aria-hidden="true" />
            {t("board.whatsapp")}
          </a>
          <a href={telUrl(phone)} className={`${styles.btn} ${styles.call}`} data-testid="board-call">
            <Phone size={18} aria-hidden="true" />
            {t("board.call")}
          </a>
        </div>
      ) : (
        <p className={styles.noPhone}>{t("board.noPhone")}</p>
      )}
    </article>
  );
}
