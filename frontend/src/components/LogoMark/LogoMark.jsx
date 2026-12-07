import styles from "./LogoMark.module.scss";

// The "स" is the mark itself (a glyph, like an icon), not translatable copy.
const MONOGRAM = "स";

/**
 * Sakhi Setu brand mark: rounded square, "स" monogram and a small bridge arc.
 * Decorative only: the brand name next to it is the accessible text.
 *
 * @param {object} props
 * @param {number} [props.size=40] Rendered width/height in px.
 * @param {"default"|"onDark"} [props.variant="default"] "onDark" for dark backgrounds (footer).
 */
export default function LogoMark({ size = 40, variant = "default" }) {
  return (
    <svg
      className={`${styles.mark} ${variant === "onDark" ? styles.onDark : ""}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
    >
      <rect className={styles.tile} x="4" y="4" width="112" height="112" rx="28" />
      <text className={styles.letter} x="60" y="76" textAnchor="middle">
        {MONOGRAM}
      </text>
      <path className={styles.arc} d="M30 98 Q60 80 90 98" />
    </svg>
  );
}
