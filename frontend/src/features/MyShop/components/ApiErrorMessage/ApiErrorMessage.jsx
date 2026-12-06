"use client";

import { useTranslations } from "next-intl";
import { translateApiError } from "@/lib/translateApiError";
import FormMessage from "@/components/FormMessage/FormMessage";
import styles from "./ApiErrorMessage.module.scss";

// Shows an error from lib/api.js through FormMessage. A backend validation
// error ("Validation failed" + errors[]) lists every message. `error` may
// also be a plain string (client-side messages). Known backend messages are
// shown in the current locale (lib/translateApiError.js); others unchanged.
export default function ApiErrorMessage({ error, type = "error" }) {
  const tApi = useTranslations("apiErrors");
  if (!error) return null;
  if (typeof error === "string") return <FormMessage type={type} message={error} />;

  const translated = translateApiError(error, tApi);
  const list = translated.errors;
  const message =
    list.length > 0 ? (
      <ul className={styles.list}>
        {list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    ) : (
      translated.message
    );

  return <FormMessage type={type} message={message} />;
}
