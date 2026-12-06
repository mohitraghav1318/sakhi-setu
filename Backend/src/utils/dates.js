// Calendar-day helpers for buy requests. `BuyRequest.neededBy` is stored as UTC midnight of the
// calendar date the buyer picked, so "today" must use the same encoding: UTC midnight of today's
// date in India (Asia/Kolkata), not today's UTC date. Between 00:00 and 05:30 IST the two differ.

const INDIA_DATE_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Today's Asia/Kolkata calendar date as a Date at UTC midnight of that date.
export function startOfTodayIndia(now = new Date()) {
  const parts = Object.fromEntries(
    INDIA_DATE_FORMAT.formatToParts(now).map(({ type, value }) => [type, value])
  );
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
}

// A request with a needed-by date before today's Indian date has expired. No date never expires.
export function isNeededByExpired(neededBy, now = new Date()) {
  return neededBy != null && new Date(neededBy) < startOfTodayIndia(now);
}
