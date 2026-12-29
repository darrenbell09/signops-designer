import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  STARTERS,
  renderSignature,
  starterById,
} from "../dist/signops-designer.mjs";

test("seven starter layouts parse and render a name", () => {
  assert.equal(STARTERS.length, 7);
  for (const starter of STARTERS) {
    const { html } = renderSignature({
      document: starter.document,
      person: SAMPLE_PERSON,
      brand: SAMPLE_BRAND,
    });
    assert.match(html, /Maya Lin/);
    assert.match(html, /<table/);
  }
});

test("dark appearance remaps the signature surface and ink", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  });
  assert.match(html, /background:#1C2426/);
  assert.match(html, /color:#F3F6F6/);
  assert.doesNotMatch(html, /background:#FFFFFF/);
});

test("light appearance keeps a white signature surface", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /background:#FFFFFF/);
  assert.match(html, /color:#11181C/);
});

test("dark preview places a dark transparent logo on a light plate", () => {
  const brand = {
    ...SAMPLE_BRAND,
    logoUrl: "https://northline.example/logo.png",
    logoDarkOnTransparent: true,
  };
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand,
    appearance: "dark",
  });
  assert.match(html, /background:#F4F6F6/);
  assert.match(html, /logo\.png/);
});

test("missing photo falls back to initials", () => {
  const { html } = renderSignature({
    document: starterById("rail"),
    person: { ...SAMPLE_PERSON, photo_url: "" },
    brand: SAMPLE_BRAND,
  });
  assert.match(html, />ML</);
});
