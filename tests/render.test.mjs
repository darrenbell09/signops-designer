import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  renderSignature,
  starterById,
} from "../dist/signops-designer.mjs";

test("renderer emits table-based HTML and resolved tokens", () => {
  const { html, text } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    variant: "newMessage",
  });
  assert.match(html, /<table/);
  assert.match(html, /Maya Lin/);
  assert.match(html, /VP Engineering/);
  assert.doesNotMatch(html, /\{\{display_name\}\}/);
  assert.match(text, /Maya Lin/);
  assert.match(text, /maya\.lin@northline\.example/);
});

test("reply variant uses the compact tree", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    variant: "reply",
  });
  assert.match(html, /Maya Lin/);
  assert.doesNotMatch(html, /aria-label="LinkedIn"/);
});

test("empty contact fields collapse", () => {
  const person = { ...SAMPLE_PERSON, mobile: "", phone: "" };
  const { html } = renderSignature({
    document: starterById("classic"),
    person,
    brand: SAMPLE_BRAND,
  });
  assert.doesNotMatch(html, /\+1 512 555 0148/);
});
