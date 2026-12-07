"use client";

import { useState, useRef, useEffect, useMemo } from "react";

export function useSearchableSelect({ options = [], value, onChange, disabled }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  // The highlight is stored with the list it was set for. When the filtered list
  // changes, the stored index no longer applies and we fall back to the first item.
  // (Derived during render instead of reset in an effect — reactCompiler rule.)
  const [highlight, setHighlight] = useState({ list: null, index: -1 });

  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Filter options by search query matching label (case-insensitive)
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const query = searchQuery.toLowerCase().trim();
    return options.filter((opt) => opt.label.toLowerCase().includes(query));
  }, [options, searchQuery]);

  const defaultIndex = filteredOptions.length > 0 ? 0 : -1;
  const highlightedIndex =
    highlight.list === filteredOptions ? highlight.index : defaultIndex;

  // Same API as a useState setter: accepts a value or an updater function.
  function setHighlightedIndex(next) {
    setHighlight((prev) => {
      const current = prev.list === filteredOptions ? prev.index : defaultIndex;
      const index = typeof next === "function" ? next(current) : next;
      return { list: filteredOptions, index };
    });
  }

  // Find currently selected option label
  const selectedOption = useMemo(() => {
    return options.find((opt) => opt.value === value) || null;
  }, [options, value]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  function handleSelect(optionValue) {
    if (disabled) return;
    onChange(optionValue);
    setIsOpen(false);
    setSearchQuery("");
  }

  function handleToggle() {
    if (disabled) return;
    setIsOpen((prev) => {
      const nextState = !prev;
      if (nextState) {
        setTimeout(() => inputRef.current?.focus(), 0);
      } else {
        setSearchQuery("");
      }
      return nextState;
    });
  }

  function handleKeyDown(e) {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
        setTimeout(() => inputRef.current?.focus(), 0);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : 0
        );
        break;

      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredOptions.length - 1
        );
        break;

      case "Enter":
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          handleSelect(filteredOptions[highlightedIndex].value);
        }
        break;

      case "Escape":
      case "Tab":
        setIsOpen(false);
        setSearchQuery("");
        break;

      default:
        break;
    }
  }

  return {
    isOpen,
    searchQuery,
    setSearchQuery,
    highlightedIndex,
    setHighlightedIndex,
    filteredOptions,
    selectedOption,
    containerRef,
    inputRef,
    handleSelect,
    handleToggle,
    handleKeyDown,
  };
}
