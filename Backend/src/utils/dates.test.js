// Run with: node --test src/utils/dates.test.js
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isNeededByExpired, startOfTodayIndia } from "./dates.js";

const iso = (date) => date.toISOString();

describe("startOfTodayIndia", () => {
  it("returns the Indian calendar date at UTC midnight", () => {
    // 2026-12-06 12:00 IST
    assert.equal(iso(startOfTodayIndia(new Date("2026-12-06T06:30:00Z"))), "2026-12-06T00:00:00.000Z");
  });

  it("is already the next day after 18:30 UTC (00:00 IST)", () => {
    assert.equal(iso(startOfTodayIndia(new Date("2026-12-06T18:29:59Z"))), "2026-12-06T00:00:00.000Z");
    assert.equal(iso(startOfTodayIndia(new Date("2026-12-06T18:30:00Z"))), "2026-12-07T00:00:00.000Z");
  });

  it("differs from the UTC date between 00:00 and 05:30 IST", () => {
    const now = new Date("2026-12-05T20:00:00Z"); // 2026-12-06 01:30 IST, still Dec 5 in UTC
    assert.equal(now.getUTCDate(), 5);
    assert.equal(iso(startOfTodayIndia(now)), "2026-12-06T00:00:00.000Z");
  });

  it("rolls over month and year", () => {
    assert.equal(iso(startOfTodayIndia(new Date("2026-12-31T19:00:00Z"))), "2027-01-01T00:00:00.000Z");
  });
});

describe("isNeededByExpired", () => {
  const neededBy = new Date("2026-12-05T00:00:00Z"); // stored needed-by date: 5 Dec

  it("keeps a request on its needed-by day (IST)", () => {
    assert.equal(isNeededByExpired(neededBy, new Date("2026-12-05T18:29:00Z")), false); // 23:59 IST, 5 Dec
  });

  it("expires it at IST midnight, before the UTC day ends", () => {
    assert.equal(isNeededByExpired(neededBy, new Date("2026-12-05T19:00:00Z")), true); // 00:30 IST, 6 Dec
  });

  it("never expires without a date", () => {
    assert.equal(isNeededByExpired(null, new Date("2030-01-01T00:00:00Z")), false);
  });
});
