import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  checkDeliverability,
  isDarkLogoOnTransparent,
  renderSignature,
  starterById,
} from "../dist/signops-designer.mjs";

test("dark logo on transparent background is detected from pixels", () => {
  const width = 4;
  const height = 4;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    const edge = i < 4 || i >= 12;
    data[i * 4] = 10;
    data[i * 4 + 1] = 10;
    data[i * 4 + 2] = 10;
    data[i * 4 + 3] = edge ? 0 : 255;
  }
  assert.equal(isDarkLogoOnTransparent({ width, height, data }), true);
});

test("light opaque logo is not flagged as dark-on-transparent", () => {
  const data = new Uint8ClampedArray(16 * 4).fill(255);
  assert.equal(isDarkLogoOnTransparent({ width: 4, height: 4, data }), false);
});

test("sample brand kit warns about a dark transparent logo for Screen 2 demos", () => {
  const doc = starterById("classic");
  const { html } = renderSignature({ document: doc, brand: SAMPLE_BRAND });
  const warnings = checkDeliverability(doc, html, SAMPLE_BRAND);
  assert.equal(SAMPLE_BRAND.logoDarkOnTransparent, true);
  assert.ok(warnings.some((item) => item.code === "dark_logo_dark_mode"));
});

test("deliverability warns when a dark transparent logo is actually in use", () => {
  const doc = starterById("classic");
  const brand = {
    ...SAMPLE_BRAND,
    logoUrl: "https://brightharbor.example/logo.png",
    logoDarkOnTransparent: true,
  };
  const { html } = renderSignature({ document: doc, brand });
  const warnings = checkDeliverability(doc, html, brand);
  assert.ok(warnings.some((item) => item.code === "dark_logo_dark_mode"));
});
