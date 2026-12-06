import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { API_ERROR_KEYS, translateApiMessage, translateApiError, apiErrorText } from "./translateApiError.js";

const load = (locale) =>
  JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "messages", locale, "apiErrors.json"), "utf8"));

// Minimal stand-in for next-intl's t(): looks up the key and fills {params}.
function makeT(messages) {
  const t = (key, params = {}) => messages[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name]));
  t.has = (key) => Object.prototype.hasOwnProperty.call(messages, key);
  return t;
}

const hi = load("hi");
const en = load("en");

test("every mapped key exists in both locales and the en text is the backend message", () => {
  for (const [message, key] of Object.entries(API_ERROR_KEYS)) {
    assert.ok(key in hi, `hi missing ${key}`);
    assert.equal(en[key], message);
  }
  assert.deepEqual(Object.keys(hi).sort(), Object.keys(en).sort());
});

test("exact messages are translated, unknown ones fall back", () => {
  const t = makeT(hi);
  assert.equal(translateApiMessage("You already have a shop.", t), hi.shopExists);
  assert.equal(translateApiMessage("Some new backend message", t), "Some new backend message");
  assert.equal(translateApiMessage("you already have a shop.", t), "you already have a shop.");
});

test("numbered image-limit message keeps its numbers", () => {
  const t = makeT(hi);
  const out = translateApiMessage("A product can have at most 4 images. This product has 3, so you can add 1 more.", t);
  assert.match(out, /4.*3.*1/);
  assert.notEqual(out, hi.imageLimit);
});

test("translateApiError maps message and every errors[] item", () => {
  const t = makeT(hi);
  const err = new Error("Validation failed");
  err.status = 400;
  err.errors = ["Enter a valid 10-digit Indian mobile number.", "Unknown thing."];
  const out = translateApiError(err, t);
  assert.equal(out.status, 400);
  assert.equal(out.message, hi.validationFailed);
  assert.deepEqual(out.errors, [hi.phoneInvalid, "Unknown thing."]);
  assert.equal(apiErrorText(err, t), `${hi.phoneInvalid} Unknown thing.`);
  assert.equal(translateApiError("plain text", t), "plain text");
  assert.equal(translateApiError(null, t), null);
});
