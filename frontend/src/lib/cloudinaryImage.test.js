// Run with: node --test src/lib/cloudinaryImage.test.js
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cldUrl } from "./cloudinaryImage.js";

const SRC = "https://res.cloudinary.com/demo/image/upload/v1796538049/lms/products/abc.png";

describe("cldUrl", () => {
  it("inserts the transformation right after /upload/", () => {
    assert.equal(
      cldUrl(SRC, 400),
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400,c_limit/v1796538049/lms/products/abc.png",
    );
  });

  it("returns non-Cloudinary URLs unchanged", () => {
    assert.equal(cldUrl("https://example.com/upload/a.png", 400), "https://example.com/upload/a.png");
    assert.equal(cldUrl("/local/a.png", 400), "/local/a.png");
  });

  it("returns the URL unchanged for a bad width or empty input", () => {
    assert.equal(cldUrl(SRC, 0), SRC);
    assert.equal(cldUrl("", 400), "");
    assert.equal(cldUrl(null, 400), null);
  });
});
