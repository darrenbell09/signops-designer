import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  blankDocument,
  loadDocument,
  renderSignature,
  saveDocument,
  starterById,
} from "../dist/signops-designer.mjs";
import { defaultDarkModeColors, lightenForDark, resolveDarkModeColors } from "../src/model/darkMode.ts";

test("parse fills missing darkMode with auto empty strings", () => {
  const loaded = loadDocument({
    schemaVersion: 2,
    id: "x",
    name: "x",
    brandKitId: "brightharbor",
    newMessage: [{ id: "r1", columns: [{ id: "c1", width: 100, blocks: [] }] }],
    reply: [],
    updatedAt: "2026-12-29T00:00:00.000Z",
  });
  assert.deepEqual(loaded.darkMode, defaultDarkModeColors());
});

test("parse round-trips darkMode hex overrides and drops invalid values", () => {
  const doc = starterById("minimal");
  doc.darkMode = { text: "#AABBCC", muted: "nope", link: "#112233", icon: "#445566" };
  const loaded = loadDocument(saveDocument(doc));
  assert.deepEqual(loaded.darkMode, { text: "#AABBCC", muted: "", link: "#112233", icon: "#445566" });
});

test("blank and starter documents include auto darkMode colors", () => {
  assert.deepEqual(blankDocument().darkMode, defaultDarkModeColors());
  assert.deepEqual(starterById("classic").darkMode, defaultDarkModeColors());
});

test("resolveDarkModeColors uses brand-aware auto defaults", () => {
  const auto = resolveDarkModeColors(defaultDarkModeColors(), SAMPLE_BRAND);
  assert.equal(auto.text, "#E8EEF2");
  assert.equal(auto.muted, "#C5D0D2");
  assert.equal(auto.icon, "#E8EEF2");
  assert.equal(auto.link, lightenForDark(SAMPLE_BRAND.primary));
  const custom = resolveDarkModeColors(
    { text: "#abcdef", muted: "bad", link: "#112233", icon: "#445566" },
    SAMPLE_BRAND,
  );
  assert.equal(custom.text, "#abcdef");
  assert.equal(custom.muted, auto.muted);
  assert.equal(custom.link, "#112233");
  assert.equal(custom.icon, "#445566");
});

test("dark render uses auto defaults and document overrides", () => {
  const autoText = renderSignature({
    document: starterById("minimal"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  });
  assert.match(autoText.html, /color:#E8EEF2/);
  assert.match(autoText.html, /color:#C5D0D2/);
  const autoLink = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  });
  assert.match(autoLink.html, new RegExp(`color:${lightenForDark(SAMPLE_BRAND.primary)}`, "i"));

  const document = starterById("minimal");
  document.darkMode = { text: "#DDE4EA", muted: "#B7C2C6", link: "#9AD7CF", icon: "#F0F4F6" };
  const { html } = renderSignature({
    document,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  });
  assert.match(html, /color:#DDE4EA/);
  assert.match(html, /color:#B7C2C6/);
  assert.doesNotMatch(html, /color:#E8EEF2/);
  const linked = starterById("classic");
  linked.darkMode = { text: "#DDE4EA", muted: "#B7C2C6", link: "#9AD7CF", icon: "#F0F4F6" };
  const linkedHtml = renderSignature({
    document: linked,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  }).html;
  assert.match(linkedHtml, /color:#9AD7CF/);
});

test("dark banner keeps the brand fill and mid-contrast label", () => {
  const { html } = renderSignature({
    document: starterById("promo"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  });
  assert.match(html, new RegExp(`background:${SAMPLE_BRAND.primary}`, "i"));
  assert.match(html, /color:#F2F4F7/);
  assert.doesNotMatch(html, /color:#FFFFFF/);
});

test("dark social badge fill keeps a dark fill so white icons stay readable", () => {
  const document = starterById("classic");
  const block = document.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.type === "social");
  assert.ok(block && block.type === "social");
  block.iconStyle = "badge-square";
  block.color = "ink";
  document.darkMode = { text: "#DDE4EA", muted: "", link: "", icon: "#F0F4F6" };
  const light = renderSignature({
    document,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  }).html;
  assert.doesNotMatch(light, /background:#F0F4F6/);
  document.darkMode = { text: "", muted: "", link: "", icon: "#1C2426" };
  const darkIcon = renderSignature({
    document,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  }).html;
  assert.match(darkIcon, /background:#1C2426/);
});
