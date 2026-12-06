"use client";

import { useState } from "react";

// Which photo is shown big. Falls back to the first one if the list shrinks.
export function useGallery(images) {
  const [activeIndex, setActiveIndex] = useState(0);
  const index = activeIndex < images.length ? activeIndex : 0;
  return { active: images[index], activeIndex: index, select: setActiveIndex };
}
