"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import Input from "@/components/Input/Input";
import styles from "./PasswordInput.module.scss";

// Large password field with a show/hide button (auth pages). Takes the same props as Input.
export default function PasswordInput(props) {
  const t = useTranslations("common");
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      size="lg"
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          className={styles.eye}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t("hidePassword") : t("showPassword")}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={22} aria-hidden="true" /> : <Eye size={22} aria-hidden="true" />}
        </button>
      }
    />
  );
}
