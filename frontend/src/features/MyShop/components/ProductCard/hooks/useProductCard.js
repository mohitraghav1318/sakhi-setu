"use client";

import { useState } from "react";

// Inline delete confirmation: the first tap shows "Yes, delete / No".
export function useProductCard(product, onDelete) {
  const [isConfirming, setIsConfirming] = useState(false);

  return {
    isConfirming,
    askDelete: () => setIsConfirming(true),
    cancelDelete: () => setIsConfirming(false),
    confirmDelete: () => {
      setIsConfirming(false);
      onDelete(product);
    },
  };
}
