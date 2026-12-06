"use client";

import styles from "./ToggleSwitch.module.scss";

// A big, labelled on/off switch (native checkbox underneath, so it is
// keyboard- and screen-reader-friendly).
export default function ToggleSwitch({ name, label, help, checked, onChange, disabled = false }) {
  return (
    <label className={`${styles.toggle} ${disabled ? styles.disabled : ""}`} htmlFor={name}>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {help && <span className={styles.help}>{help}</span>}
      </span>
      <input
        id={name}
        name={name}
        type="checkbox"
        role="switch"
        className={styles.input}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </label>
  );
}
