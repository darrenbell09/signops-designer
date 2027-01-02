import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  STARTERS,
  renderSignature,
  starterById,
} from "../dist/signops-designer.mjs";

test("starter layouts parse and render, with Blank first", () => {
  assert.equal(STARTERS[0]?.id, "blank");
  assert.ok(STARTERS.length >= 13);
  for (const starter of STARTERS) {
    const { html } = renderSignature({
      document: starter.document,
      person: SAMPLE_PERSON,
      brand: SAMPLE_BRAND,
    });
    assert.match(html, /<table/);
    if (starter.id !== "blank") assert.match(html, /Nia Voss/);
  }
});

test("dark appearance remaps the signature surface and ink", () => {
  const { html } = renderSignature({
    document: starterById("minimal"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  });
  assert.match(html, /background:#1C2426/);
  assert.match(html, /color:#E8EEF2/);
  assert.doesNotMatch(html, /background:#FFFFFF/);
});

test("light appearance keeps a white signature surface", () => {
  const { html } = renderSignature({
    document: starterById("minimal"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /background:#FFFFFF/);
  assert.match(html, /color:#17191C/);
});

test("dark preview places a dark transparent logo on a light plate", () => {
  const brand = {
    ...SAMPLE_BRAND,
    logoUrl: "https://brightharbor.example/logo.png",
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
  const lightRow = starterById("classic");
  lightRow.newMessage[0].background = "#FFFFFF";
  const remapped = renderSignature({
    document: lightRow,
    person: SAMPLE_PERSON,
    brand,
    appearance: "dark",
  }).html;
  assert.doesNotMatch(remapped, /background:#FFFFFF/i);
  assert.match(remapped, /background:#1C2426/);
  assert.match(remapped, /background:#F4F6F6/);
});

test("sample logo renders as an image and the divider keeps a visible rule", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /<img src="\.\/assets\/logo\.svg"/);
  assert.match(html, /width="52"/);
  assert.match(html, /border-top:3px solid #F0A860/);
  assert.doesNotMatch(html, />NV</);
  assert.match(html, /aria-label="LinkedIn"/);
  assert.match(html, /src="\.\/assets\/social\/white\/linkedin\.png"/);
  assert.match(html, /<tr><td style="padding-right:6px"><a href="https:\/\/www\.linkedin\.com\/in\/example"/);
  assert.doesNotMatch(html, /<svg/i);
  assert.match(html, /Summer sailings are open/);
});

test("missing photo omits the image column instead of initials", () => {
  const { html } = renderSignature({
    document: starterById("rail"),
    person: { ...SAMPLE_PERSON, photo_url: "" },
    brand: SAMPLE_BRAND,
  });
  assert.doesNotMatch(html, />NV</);
  assert.doesNotMatch(html, /<img[^>]*height="76"/);
  assert.match(html, /Nia Voss/);
  // Surviving text column spans the full signature width (no reserved empty photo slot).
  assert.match(html, /width="560"/);
});

test("photo present keeps the image column", () => {
  const { html } = renderSignature({
    document: starterById("rail"),
    person: { ...SAMPLE_PERSON, photo_url: "https://brightharbor.example/nia.png" },
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /nia\.png/);
  assert.match(html, /width="76"/);
  assert.match(html, /Nia Voss/);
});
