// Run with: node --test src/features/MyShop/data/aiDraft.test.js
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyDraftToValues, draftPhotoTips, draftPriceRange } from "./aiDraft.js";

const empty = {
  title: "",
  description: "",
  category: "HANDICRAFTS",
  price: "",
  unit: "",
  minOrderQty: "1",
  isAvailable: true,
};
const draft = {
  title: "आम का अचार (500 ग्राम)",
  description: "घर का बना आम का अचार, सरसों के तेल में।",
  category: "PAPAD_PICKLE_MAKING",
  unit: "PIECE",
  priceRange: { min: 150, max: 250 },
  photoTips: ["दिन की रोशनी में फोटो लें।"],
};

describe("applyDraftToValues", () => {
  it("fills title, description, category and unit; never price", () => {
    const { values, filled } = applyDraftToValues(empty, draft);
    assert.deepEqual(filled, ["title", "description", "category", "unit"]);
    assert.equal(values.title, draft.title);
    assert.equal(values.category, "PAPAD_PICKLE_MAKING");
    assert.equal(values.unit, "PIECE");
    assert.equal(values.price, "");
    assert.equal(values.minOrderQty, "1");
  });

  it("null or unknown category/unit leaves the current value and is not marked", () => {
    const { values, filled } = applyDraftToValues(empty, { ...draft, category: null, unit: "JAR" });
    assert.deepEqual(filled, ["title", "description"]);
    assert.equal(values.category, "HANDICRAFTS");
    assert.equal(values.unit, "");
  });

  it("does not mutate the input and ignores a missing draft", () => {
    const copy = { ...empty };
    applyDraftToValues(copy, draft);
    assert.deepEqual(copy, empty);
    assert.deepEqual(applyDraftToValues(empty, null), { values: empty, filled: [] });
  });
});

describe("draftPriceRange / draftPhotoTips", () => {
  it("accepts a valid range and rejects bad ones", () => {
    assert.deepEqual(draftPriceRange(draft), { min: 150, max: 250 });
    assert.equal(draftPriceRange({ priceRange: null }), null);
    assert.equal(draftPriceRange({ priceRange: { min: 300, max: 100 } }), null);
    assert.equal(draftPriceRange({ priceRange: { min: 0, max: 100 } }), null);
    assert.equal(draftPriceRange({}), null);
  });

  it("keeps at most 3 non-empty tips", () => {
    assert.deepEqual(draftPhotoTips({ photoTips: ["a", "", "b", "c", "d"] }), ["a", "b", "c"]);
    assert.deepEqual(draftPhotoTips({ photoTips: "x" }), []);
  });
});
