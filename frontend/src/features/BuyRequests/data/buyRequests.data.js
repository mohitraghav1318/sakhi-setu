// Limits mirror the backend validator (Phase 4a report, "BuyRequestInput").
export const REQUEST_LIMITS = {
  titleMin: 5,
  titleMax: 100,
  descriptionMin: 10,
  descriptionMax: 1000,
  quantityMin: 1,
  quantityMax: 1000000,
  placeMax: 100,
  neededByMaxDays: 365,
};

export const BOARD_PATH = "/buy-requests";
export const MINE_PATH = "/buy-requests/mine";
export const NEW_PATH = "/buy-requests/new";

export const PAGE_SIZE = 12;

// Board filters that live in the URL. Page is not in the URL ("Load more" appends).
export const BOARD_FILTER_KEYS = ["q", "category", "state", "district"];

export function readBoardFilters(searchParams) {
  const filters = {};
  BOARD_FILTER_KEYS.forEach((key) => {
    filters[key] = searchParams.get(key) || "";
  });
  return filters;
}

export function boardFiltersToQuery(filters) {
  const query = {};
  BOARD_FILTER_KEYS.forEach((key) => {
    if (filters[key]) query[key] = filters[key];
  });
  return query;
}

// ---- Dates ----
// The backend compares neededBy with the current UTC day, so the form does too.
const DAY_MS = 24 * 3600 * 1000;
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

export const todayUtcIso = (now = Date.now()) => isoDay(now);
export const maxNeededByIso = (now = Date.now()) => isoDay(now + REQUEST_LIMITS.neededByMaxDays * DAY_MS);

// An OPEN request whose neededBy day is before today is off the board.
export function isExpired(request, now = Date.now()) {
  if (request.status !== "OPEN" || !request.neededBy) return false;
  return request.neededBy.slice(0, 10) < todayUtcIso(now);
}

// neededBy is a calendar date stored as UTC midnight: format it in UTC so it
// never shows as the day before.
export function formatNeededBy(iso, locale) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso),
  );
}

export function formatDate(iso, locale) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

// Messages the API returns that the UI translates instead of printing in English.
export const OPEN_CAP_MESSAGE = "You already have 20 open requests";
export const isOpenCapError = (err) => err?.status === 400 && String(err.message).startsWith(OPEN_CAP_MESSAGE);
