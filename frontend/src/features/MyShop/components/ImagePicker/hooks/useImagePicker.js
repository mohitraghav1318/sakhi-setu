"use client";

import { useEffect, useRef, useState } from "react";
import { IMAGE_RULES } from "../../../data/myShop.data";

function fileProblem(file) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!IMAGE_RULES.extensions.includes(ext) || !IMAGE_RULES.mimeTypes.includes(file.type)) return "errorType";
  if (file.size > IMAGE_RULES.maxBytes) return "errorSize";
  return null;
}

// Photos picked but not uploaded yet. Each gets an object URL for the
// preview; URLs are revoked when a photo is removed, cleared, or on unmount.
// The same checks as the backend run here (type, ≤2 MB, ≤4 incl. existing).
export function useImagePicker({ existingCount, t }) {
  const [pending, setPending] = useState([]); // [{ id, file, url }]
  const [pickErrors, setPickErrors] = useState([]);
  const urlsRef = useRef(new Set());
  const nextIdRef = useRef(1);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  function addFiles(fileList) {
    const errors = [];
    const accepted = [];
    let room = IMAGE_RULES.maxImages - existingCount - pending.length;

    for (const file of Array.from(fileList)) {
      const problem = fileProblem(file);
      if (problem) {
        errors.push(t(problem, { name: file.name }));
        continue;
      }
      if (room <= 0) {
        if (!errors.includes(t("errorCount"))) errors.push(t("errorCount"));
        continue;
      }
      const url = URL.createObjectURL(file);
      urlsRef.current.add(url);
      accepted.push({ id: nextIdRef.current++, file, url });
      room -= 1;
    }

    setPickErrors(errors);
    if (accepted.length) setPending((prev) => [...prev, ...accepted]);
  }

  function removePending(id) {
    const item = pending.find((p) => p.id === id);
    if (item) {
      URL.revokeObjectURL(item.url);
      urlsRef.current.delete(item.url);
    }
    setPending((prev) => prev.filter((p) => p.id !== id));
    setPickErrors([]);
  }

  function clearPending() {
    pending.forEach((p) => {
      URL.revokeObjectURL(p.url);
      urlsRef.current.delete(p.url);
    });
    setPending([]);
  }

  return {
    pending,
    pendingFiles: pending.map((p) => p.file),
    pickErrors,
    addFiles,
    removePending,
    clearPending,
  };
}
