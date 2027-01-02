import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("designer canvas chrome", () => {
  it("keeps the toolbar on one row and tucks secondary view actions into View", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-top,\.sod-bar\{[^}]*flex-wrap:nowrap/);
    assert.match(css, /\.sod-grid\{[^}]*grid-template-columns:148px/);
    assert.match(css, /\.sod-drop\{[^}]*min-height:220px/);
    assert.match(css, /\.sod-mail\{[^}]*min-height:220px/);
    assert.match(css, /\.sod-sig-end\{/);
    assert.match(css, /\.sod-artboard-open\{/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /Signature ends here/);
    assert.match(canvas, /Drop a block here to add a row/);
    assert.match(mount, /sod-width-seg/);
    assert.match(mount, /sod-view-menu/);
    assert.match(mount, /"View"/);
    assert.match(mount, /Mail chrome/);
    assert.match(mount, /Show fields/);
    assert.doesNotMatch(mount, /sod-width-select/);
    assert.match(mount, /starterById\("classic"\)/);
  });

  it("opens the style panel only after a block, row, or column is selected", () => {
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /let rightOpen = false/);
    assert.match(mount, /rightOpen = Boolean\(selectedId \|\| selectedRowId \|\| selectedColumnId\)/);
  });
});
