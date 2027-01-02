import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("designer responsive layout", () => {
  it("keeps the compact canvas on one full-width column", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /@media \(max-width:1023px\)/);
    assert.match(css, /\.sod-grid\.right-collapsed,.sod-grid\.left-collapsed\.right-collapsed/);
    assert.match(css, /grid-template-columns:minmax\(0,1fr\)/);
    assert.match(css, /data-pane="style"\]\.right-collapsed > \.sod-pane\.right/);
    assert.match(css, /\.sod-split\{visibility:hidden;pointer-events:none\}/);
    assert.doesNotMatch(css, /\.sod-split\{display:none\}/);
  });

  it("remeasures the canvas after layout changes", () => {
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    const preview = readFileSync(new URL("../src/editor/fitPreview.ts", import.meta.url), "utf8");
    assert.match(mount, /new ResizeObserver/);
    assert.match(mount, /watchCanvas/);
    assert.match(preview, /scroll\.clientWidth < 32/);
    assert.doesNotMatch(preview, /Math\.max\(160, scroll\.clientWidth/);
  });

  it("collapses phone controls into More and keeps Publish visible", () => {
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(mount, /"More"/);
    assert.match(mount, /sod-publish/);
    assert.match(mount, /Editing is easiest on a larger screen/);
    assert.match(css, /\.sod-more-menu\{display:inline-flex;position:static\}/);
    assert.match(css, /\.sod-gallery\{grid-template-columns:minmax\(0,1fr\)\}/);
  });

  it("wraps the preview bar instead of scrolling it sideways from 600px to 1023px", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /@media \(max-width:1023px\)\{\s*\.sod-bar\{flex-wrap:wrap/);
    assert.match(css, /@container \(max-width:1023px\)\{\s*\.sod-bar\{flex-wrap:wrap/);
    assert.match(css, /\.sod-bar \.sod-bar-group\{flex:1 1 100%;flex-wrap:wrap/);
  });

  it("adds a tapped block and returns to the canvas on a compact layout", () => {
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /mobilePane = "canvas"/);
    assert.match(mount, /kind: "beside"/);
    assert.match(mount, /kind: "row"/);
  });
});
