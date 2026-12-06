"use client";

import { useEffect, useState } from "react";

// A text box that commits to the URL after the person stops typing.
// `urlValue` is the value in the URL; when it changes from outside
// (back button, "clear filters") the box follows it.
export function useDebouncedText(urlValue, commit, delay = 400) {
  const [text, setText] = useState(urlValue);
  const [lastUrlValue, setLastUrlValue] = useState(urlValue);

  // Adjust state while rendering (React's pattern for following a changed prop).
  if (urlValue !== lastUrlValue) {
    setLastUrlValue(urlValue);
    if (urlValue !== text.trim()) setText(urlValue);
  }

  useEffect(() => {
    if (text.trim() === urlValue) return;
    const id = setTimeout(() => commit(text.trim()), delay);
    return () => clearTimeout(id);
  }, [text, urlValue, commit, delay]);

  return [text, setText];
}
