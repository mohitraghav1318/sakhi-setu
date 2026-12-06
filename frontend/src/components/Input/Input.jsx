"use client";

import styles from "./Input.module.scss";

// `prefix` (e.g. "+91", "₹"), `hint`, `inputMode`, `maxLength`, `min`, `max`, `step`
// and `disabled` are optional; without them the input renders as before.
export default function Input({
  label,
  type = "text",
  name,
  value,
  onChange,
  placeholder,
  error,
  required = false,
  autoComplete,
  prefix,
  hint,
  inputMode,
  maxLength,
  min,
  max,
  step,
  disabled = false,
}) {
  const describedBy = [error && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(" ");

  const input = (
    <input
      id={name}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      autoComplete={autoComplete}
      inputMode={inputMode}
      maxLength={maxLength}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      className={`${styles.input} ${prefix ? styles.inputWithPrefix : ""} ${error ? styles.inputError : ""}`}
      aria-invalid={!!error}
      aria-describedby={describedBy || undefined}
    />
  );

  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={name} className={styles.label}>
          {label}
        </label>
      )}
      {prefix ? (
        <div className={`${styles.prefixWrap} ${error ? styles.inputError : ""}`}>
          <span className={styles.prefix} aria-hidden="true">
            {prefix}
          </span>
          {input}
        </div>
      ) : (
        input
      )}
      {hint && !error && (
        <span id={`${name}-hint`} className={styles.hintText}>
          {hint}
        </span>
      )}
      {error && (
        <span id={`${name}-error`} className={styles.errorText}>
          {error}
        </span>
      )}
    </div>
  );
}
