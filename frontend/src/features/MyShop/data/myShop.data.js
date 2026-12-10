// Mirrors the Prisma ProductUnit enum and the backend validators
// (Backend/src/utils/validators.js). Keep in sync if those change.
export const UNIT_KEYS = ["PIECE", "KG", "GRAM", "LITRE", "DOZEN", "PACKET", "METER"];

export const SHOP_LIMITS = {
  shopNameMin: 2,
  shopNameMax: 60,
  bioMax: 300,
  districtMax: 100,
};

export const PRODUCT_LIMITS = {
  titleMin: 3,
  titleMax: 100,
  descriptionMin: 10,
  descriptionMax: 2000,
  priceMin: 1,
  priceMax: 1000000,
};

// Matches Backend validateListingDraftInput (POST /api/ai/listing-draft).
export const AI_DRAFT_LIMITS = { textMin: 5, textMax: 500 };

// Form fields an AI draft may fill (price never: the range is only a hint).
export const AI_DRAFT_FIELDS = ["title", "description", "category", "unit"];

// Matches src/middleware/uploadImages.js: extension AND mimetype are checked.
export const IMAGE_RULES = {
  maxImages: 4,
  maxBytes: 2 * 1024 * 1024,
  extensions: ["jpg", "jpeg", "png", "webp"],
  mimeTypes: ["image/jpeg", "image/png", "image/webp"],
  accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
};

export const WHATSAPP_PATTERN = /^[6-9]\d{9}$/;

export const MY_SHOP_PATH = "/my-shop";
export const NEW_PRODUCT_PATH = "/my-shop/products/new";
export const editProductPath = (productId) => `/my-shop/products/${productId}/edit`;

// Counts shown in the shop header, computed from the loaded list so they stay
// right after optimistic hide/show/delete.
export function countProducts(products) {
  const hidden = products.filter((p) => p.status === "HIDDEN").length;
  return { total: products.length, active: products.length - hidden, hidden };
}

// ---- Inquiry inbox (Phase 3b) ----
export const INQUIRY_FILTERS = ["", "NEW", "CONTACTED", "CLOSED"]; // "" = all

// The one action offered for each status: NEW → contacted, CONTACTED → closed, CLOSED → reopen (NEW).
export const INQUIRY_ACTION = {
  NEW: { next: "CONTACTED", labelKey: "markContacted" },
  CONTACTED: { next: "CLOSED", labelKey: "close" },
  CLOSED: { next: "NEW", labelKey: "reopen" },
};

const UNITS = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

// "2 hours ago" / "2 घंटे पहले". `now` is passed in (ms) so rendering stays pure.
export function relativeTime(date, now, locale) {
  const seconds = Math.round((new Date(date).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.trunc(seconds / size), unit);
  }
  return rtf.format(0, "second");
}
