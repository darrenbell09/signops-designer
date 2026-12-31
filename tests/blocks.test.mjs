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
    assert.match(css, /\.sod-mini\{[^}]*top:-34px/);
    assert.match(css, /\.sod-insert\{/);
    assert.match(css, /\.sod-root\.sod-dragging \.sod-insert\.is-over/);
    assert.doesNotMatch(css, /\.sod-drop-hint/);
    assert.match(css, /\.sod-layout-row:hover > \.sod-row-handle/);
    assert.doesNotMatch(css, /\.sod-layout-row\.selected > \.sod-row-handle/);
    assert.match(css, /\.sod-block\.sod-media > \.sod-block-body\{width:max-content/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /sod-media/);
    assert.match(canvas, /Add logo/);
    assert.match(canvas, /#assets/);
  });

  it("keeps column moves in the inspector, not the canvas chrome", () => {
    const inspector = readFileSync(new URL("../src/editor/inspector.ts", import.meta.url), "utf8");
    assert.match(inspector, /Column left/);
    assert.match(inspector, /Column right/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.doesNotMatch(canvas, /Column left|colLeft|Move to column/);
  });
});
