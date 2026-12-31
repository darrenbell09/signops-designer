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

  it("pins a warning badge to the logo image body, not the row", () => {
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(canvas, /warnDarkLogo/);
    assert.match(canvas, /sod-logo-warn/);
    assert.match(canvas, /body\.append\(\s*el\(\s*"span",\s*\{\s*class: "sod-logo-warn"/);
    assert.doesNotMatch(canvas, /card\.append\(\s*el\(\s*"span",\s*\{\s*class: "sod-logo-warn"/);
    assert.match(css, /\[data-type="logo"\] > \.sod-block-body\{position:relative\}/);
    assert.match(css, /\.sod-logo-warn\{/);
    assert.match(css, /\.sod-deliverability\{/);
  });
});
