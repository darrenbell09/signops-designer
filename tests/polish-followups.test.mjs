import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("designer polish follow-ups (issue #15)", () => {
  it("uses tight proto canvas row spacing", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-insert\{height:0/);
    assert.match(css, /\.sod-root\.sod-dragging \.sod-insert\{height:18px/);
    assert.match(css, /\.sod-layout-row\{position:relative;padding:0/);
    assert.match(css, /\.sod-block\{[^}]*margin:0/);
    assert.match(css, /\.sod-mail-body td\{padding-top:0!important;padding-bottom:0!important\}/);
    assert.match(css, /\.sod-drop\{[^}]*padding-top:0/);
    assert.doesNotMatch(css, /\.sod-layout-row\{[^}]*padding:2px 4px 2px 18px/);
  });

  it("renders row hover labels as horizontal chips like the block-name chip", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-root \.sod-layout-row > \.sod-row-handle\{[^}]*position:absolute/);
    assert.match(css, /\.sod-root \.sod-layout-row > \.sod-row-handle\{[^}]*writing-mode:horizontal-tb/);
    assert.match(css, /\.sod-root \.sod-layout-row > \.sod-row-handle\{[^}]*border-radius:var\(--so-radius-pill\)/);
    assert.match(css, /\.sod-root \.sod-layout-row > \.sod-row-handle\{[^}]*font:600 10px var\(--so-font\)/);
    assert.match(css, /\.sod-root \.sod-layout-row > \.sod-row-handle\{[^}]*right:calc\(100% \+ 20px\)/);
    assert.doesNotMatch(css, /\.sod-root \.sod-layout-row > \.sod-row-handle\{[^}]*right:8px/);
    assert.match(css, /\.sod-layout-row:has\(\.sod-block\.selected\) > \.sod-row-handle\{opacity:0/);
    assert.doesNotMatch(css, /\.sod-row-handle\{[^}]*writing-mode:vertical-rl/);
    assert.match(css, /\.sod-layout-row:hover > \.sod-row-handle\{opacity:\.55/);
    assert.match(css, /\.sod-root\.sod-dragging \.sod-layout-row > \.sod-row-handle/);
    assert.doesNotMatch(css, /\.sod-layout-row\.selected > \.sod-row-handle/);
  });

  it("exposes Insert field as a + Insert field button/menu in the inspector", () => {
    const inspector = readFileSync(new URL("../src/editor/inspector.ts", import.meta.url), "utf8");
    assert.match(inspector, /\+ Insert field/);
    assert.match(inspector, /sod-insert-field/);
    assert.doesNotMatch(inspector, /section\("Insert field"/);
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-section \.sod-insert-field > summary\{[^}]*padding:0 10px/);
    assert.match(css, /\.sod-insert-field-menu/);
  });

  it("keeps the zoom control outside the scaled scrollport so it stays visible at 125%", () => {
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /sod-canvas-scroll/);
    assert.match(canvas, /pane\.append\(scroll\);/);
    assert.match(canvas, /pane\.append\(zoomBar\);/);
    assert.match(canvas, /sod-zoom-float/);
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-root\{[^}]*height:100%/);
    assert.match(css, /\.sod-grid\{[^}]*flex:1 1 auto;min-height:0/);
    assert.match(css, /\.sod-canvas\{[^}]*overflow:hidden/);
    assert.match(css, /\.sod-canvas-scroll\{[^}]*overflow:auto/);
    assert.match(css, /\.sod-zoom-float\{position:absolute;right:16px;bottom:16px/);
    const demo = readFileSync(new URL("../demo/demo.css", import.meta.url), "utf8");
    assert.match(demo, /\.main\.designer-main\{[^}]*height:100%/);
    assert.match(demo, /#designer-host\{[^}]*height:100%/);
  });
});
