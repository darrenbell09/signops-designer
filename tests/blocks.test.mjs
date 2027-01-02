import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("designer blocks chrome", () => {
  it("labels the palette to match the approved Screen 2 blocks", () => {
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    for (const label of ["Name & title", "Contact rows", "Social icons", "Banner / CTA", "Legal text", "2 columns"]) {
      assert.match(mount, new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    }
    assert.match(mount, /toolboxTab: "blocks" \| "fields"/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /Alt\+↑/);
    assert.match(canvas, /sod-insert/);
    assert.doesNotMatch(canvas, /sod-drop-hint/);
  });

  it("floats the selection toolbar and shows a thin mid-drag insertion line", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-mini\.sod-canvas-actions\{top:8px;left:50%/);
    assert.doesNotMatch(css, /\.sod-mini\{position:absolute;right:0;top:-34px/);
    assert.doesNotMatch(css, /\.sod-block-tag/);
    assert.match(css, /\.sod-insert\{/);
    assert.match(css, /\.sod-root\.sod-dragging \.sod-insert\.is-over/);
    assert.doesNotMatch(css, /\.sod-drop-hint/);
    assert.match(css, /\.sod-layout-row:hover > \.sod-row-handle/);
    assert.doesNotMatch(css, /\.sod-layout-row\.selected > \.sod-row-handle/);
    assert.match(css, /\.sod-root \.sod-layout-row > \.sod-row-handle\{[^}]*writing-mode:horizontal-tb/);
    assert.doesNotMatch(css, /\.sod-row-handle\{[^}]*writing-mode:vertical-rl/);
    assert.match(css, /\.sod-block\.sod-media > \.sod-block-body\{width:max-content/);
    assert.match(css, /\[data-type="logo"\]\.sod-media/);
    assert.match(css, /\[data-type="photo"\]\.sod-media[^}]*min-width:72px/);
    assert.doesNotMatch(css, /\.sod-block\.sod-media > \.sod-block-body td\{width:auto!important\}/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /sod-media/);
    assert.match(canvas, /Add logo/);
    assert.match(canvas, /#assets/);
  });

  it("keeps photo blocks at a 72px square while logo selection still hugs", () => {
    const html = readFileSync(new URL("../src/render/html.ts", import.meta.url), "utf8");
    assert.match(html, /case "photo":/);
    assert.match(html, /width="\$\{block\.size\}"/);
    assert.match(html, /height="\$\{block\.size\}"/);
    const ops = readFileSync(new URL("../src/model/ops.ts", import.meta.url), "utf8");
    assert.match(ops, /type, size: 72,/);
    const starters = readFileSync(new URL("../src/model/starters.ts", import.meta.url), "utf8");
    assert.match(starters, /photo\("c_photo", 104/);
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\[data-type="photo"\]\.sod-media > \.sod-block-body td\{[^}]*min-width:72px/);
    assert.match(css, /\[data-type="logo"\]\.sod-media > \.sod-block-body td\{width:auto!important\}/);
  });

  it("keeps column moves in the inspector, not the canvas chrome", () => {
    const inspector = readFileSync(new URL("../src/editor/inspector.ts", import.meta.url), "utf8");
    assert.match(inspector, /Column left/);
    assert.match(inspector, /Column right/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.doesNotMatch(canvas, /Column left|colLeft|Move to column/);
  });
});
