export const ADMIN_MARKETPLACE_PATH = "/admin/marketplace";
export const ADMIN_PAGE_SIZE = 20;

export const TABS = ["sellers", "products", "buyRequests"];

// Status filter options per tab ("" = all).
export const STATUS_FILTERS = {
  sellers: ["", "ACTIVE", "SUSPENDED"],
  products: ["", "ACTIVE", "HIDDEN"],
  buyRequests: ["", "OPEN", "CLOSED"],
};

export function formatDate(iso, locale) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso),
  );
}
