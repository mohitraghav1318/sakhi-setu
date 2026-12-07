// Run with: node --test src/features/Auth/data/landing.test.js
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { landingPath } from "./landing.js";

const member = { role: "SHG_MEMBER" };
const buyer = { role: "BUYER" };

describe("landingPath", () => {
  it("uses the role default without a redirect", () => {
    assert.equal(landingPath(member), "/dashboard");
    assert.equal(landingPath(buyer), "/buy-requests/mine");
    assert.equal(landingPath(null), "/dashboard");
  });

  it("keeps a same-site redirect", () => {
    assert.equal(landingPath(member, "/courses/6"), "/courses/6");
    assert.equal(landingPath(buyer, "/buy-requests/new?x=1"), "/buy-requests/new?x=1");
  });

  it("rejects off-site and malformed redirects", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "evil.com", "", 42]) {
      assert.equal(landingPath(member, bad), "/dashboard", String(bad));
    }
  });

  it("rejects auth pages, with or without a locale or query", () => {
    for (const bad of ["/login", "/register", "/hi/login", "/en/register", "/login?redirect=/x", "/register/"]) {
      assert.equal(landingPath(buyer, bad), "/buy-requests/mine", bad);
    }
    assert.equal(landingPath(member, "/loginhelp"), "/loginhelp");
  });
});
