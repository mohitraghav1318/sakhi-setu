import styles from "./Highlight.module.scss";

// A heading with one marigold-highlighted phrase: "{before} [highlight] {after}".
// Empty parts are skipped so English and Hindi word orders both work.
export default function Highlight({ as: Tag = "h2", before, highlight, after, className, id, tone = "light" }) {
  return (
    <Tag id={id} className={className}>
      {before ? `${before} ` : null}
      <span className={`${styles.mark} ${tone === "dark" ? styles.onDark : ""}`}>{highlight}</span>
      {after ? ` ${after}` : null}
    </Tag>
  );
}
