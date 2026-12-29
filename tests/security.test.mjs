import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  loadDocument,
  renderSignature,
  sanitizeHtml,
  starterById,
} from "../dist/signops-designer.mjs";

test("brand kit values cannot break out of style attributes", () => {
  const brand = {
    ...SAMPLE_BRAND,
    fontStack: 'Arial"><a href="https://evil.example/phish">click</a><span style="font-family:Arial',
    primary: '#0F766E"><img src="https://evil.example/x.png"',
  };
  const { html } = renderSignature({
    document: starterById("promo"),
    person: SAMPLE_PERSON,
    brand,
  });
  assert.doesNotMatch(html, /evil\.example/);
  assert.doesNotMatch(html, /<a href="https:\/\/evil/);
});

test("divider and spacer keep a non-breaking space instead of a literal entity", () => {
  const doc = starterById("rail");
  const { html } = renderSignature({ document: doc, person: SAMPLE_PERSON, brand: SAMPLE_BRAND });
  assert.doesNotMatch(html, /&amp;nbsp;/);
  assert.doesNotMatch(html, />&nbsp;</);
});

test("sanitizer drops token-shaped and unsafe mailto URLs", () => {
  assert.equal(sanitizeHtml('<a href="{{javascript:alert(1)}}">x</a>'), "<a>x</a>");
  assert.equal(sanitizeHtml('<a href="mailto:javascript:alert(1)@x">x</a>'), "<a>x</a>");
});

test("blank-target links receive rel noopener noreferrer", () => {
  const clean = sanitizeHtml('<a href="https://brightharbor.example" target="_blank">Site</a>');
  assert.match(clean, /rel="noopener noreferrer"/);
});

test("invalid JSON throws a document error", () => {
  assert.throws(() => loadDocument("{"), /invalid/i);
});
