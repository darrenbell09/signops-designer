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

test("sample logo renders as an image and the divider keeps a visible rule", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /<img src="\.\/assets\/logo\.svg"/);
  assert.match(html, /width="52"/);
  assert.match(html, /border-top:2px solid #0F766E/);
  assert.match(html, />ML</);
  assert.match(html, /aria-label="LinkedIn"/);
  assert.match(html, /<tr><td style="padding-right:6px"><a href="https:\/\/www\.linkedin\.com\/in\/example"/);
  assert.match(html, /See this quarter/);
});

test("missing photo falls back to initials", () => {
  const { html } = renderSignature({
    document: starterById("rail"),
    person: { ...SAMPLE_PERSON, photo_url: "" },
    brand: SAMPLE_BRAND,
  });
  assert.match(html, />ML</);
});
