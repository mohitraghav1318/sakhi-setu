import FormMessage from "@/components/FormMessage/FormMessage";
import styles from "./ApiErrorMessage.module.scss";

// Shows an error from lib/api.js through FormMessage. A backend validation
// error ("Validation failed" + errors[]) lists every message. `error` may
// also be a plain string (client-side messages).
export default function ApiErrorMessage({ error, type = "error" }) {
  if (!error) return null;
  if (typeof error === "string") return <FormMessage type={type} message={error} />;

  const list = error.errors || [];
  const message =
    list.length > 0 ? (
      <ul className={styles.list}>
        {list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    ) : (
      error.message
    );

  return <FormMessage type={type} message={message} />;
}
