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
    assert.match(canvas, /sod-drop-hint/);
  });

  it("floats the selection toolbar and shows mid-drag drop hints", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-mini\{[^}]*top:-34px/);
    assert.match(css, /\.sod-drop-hint/);
    assert.match(css, /\.sod-root\.sod-dragging \.sod-drop-hint/);
  });
});
