// Shared by the marketplace, product and shop pages.
// Limits mirror the backend inquiry validator (Phase 3a report, "Inquiry input").
export const INQUIRY_LIMITS = {
  nameMin: 2,
  nameMax: 60,
  messageMin: 5,
  messageMax: 500,
};

export const PHONE_PATTERN = /^[6-9]\d{9}$/;

export const SORT_OPTIONS = [
  { value: "newest", labelKey: "sortNewest" },
  { value: "price_asc", labelKey: "sortPriceAsc" },
  { value: "price_desc", labelKey: "sortPriceDesc" },
];

// Query-string keys owned by /marketplace. Page is not in the URL:
// "Load more" appends, and any filter change starts again from page 1.
export const FILTER_KEYS = ["q", "category", "state", "district", "sort"];

export const PAGE_SIZE = 12;

// Image widths requested from Cloudinary (see lib/cloudinaryImage.js).
export const IMG_WIDTH = { card: 400, main: 900, thumb: 160 };

export const MARKETPLACE_PATH = "/marketplace";
export const productPath = (id) => `/marketplace/${id}`;
export const shopPath = (id) => `/shop/${id}`;

// Reads the filters from URLSearchParams; unknown sort falls back to "newest".
export function readFilters(searchParams) {
  const get = (key) => searchParams.get(key) || "";
  const sort = get("sort");
  return {
    q: get("q"),
    category: get("category"),
    state: get("state"),
    district: get("district"),
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? sort : "newest",
  };
}

// Builds the query object for the URL: empty values and the default sort are left out.
export function filtersToQuery(filters) {
  const query = {};
  FILTER_KEYS.forEach((key) => {
    const value = filters[key];
    if (!value || (key === "sort" && value === "newest")) return;
    query[key] = value;
  });
  return query;
}

export const hasActiveFilters = (filters) => Object.keys(filtersToQuery(filters)).length > 0;

// Keeps only digits and drops a leading 91 / 0 ("+91 98765-43210" → "9876543210").
export function normalizePhone(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export const whatsappUrl = (number, text) =>
  `https://wa.me/91${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const telUrl = (number) => `tel:+91${number}`;

// Absolute page URL for sharing, e.g. https://site/hi/marketplace/5. Browser only.
export function absoluteUrl(locale, path) {
  return `${window.location.origin}/${locale}${path}`;
}
