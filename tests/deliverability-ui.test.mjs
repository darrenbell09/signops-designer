import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("deliverability panel and dark-logo badge", () => {
  it("ships an inline deliverability panel with a light-logo fix action", () => {
    const panel = readFileSync(new URL("../src/editor/deliverabilityPanel.ts", import.meta.url), "utf8");
    assert.match(panel, /Deliverability check/);
    assert.match(panel, /sod-deliverability-count/);
    assert.match(panel, /Use light logo variant/);
    assert.match(panel, /\$\{warnings\.length\} warning/);
    assert.doesNotMatch(panel, /• \$\{warnings\.length\}/);
    assert.match(panel, /dark_logo_dark_mode/);
  });

  it("keeps logo warnings in the inspector instead of over the signature", () => {
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    const inspector = readFileSync(new URL("../src/editor/inspector.ts", import.meta.url), "utf8");
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.doesNotMatch(canvas, /sod-logo-warn/);
    assert.doesNotMatch(canvas, /sod-logo-hint/);
    assert.match(inspector, /sod-logo-warn-note/);
    assert.match(inspector, /This logo may fade on dark backgrounds/);
    assert.match(inspector, /sod-logo-hint-note/);
    assert.doesNotMatch(css, /\.sod-logo-warn\{/);
    assert.match(css, /\.sod-logo-warn-note/);
    assert.match(css, /\.sod-deliverability\{/);
  });
});
