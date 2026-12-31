import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DEFAULT_ZOOM, ZOOM_LEVELS, zoomClass } from "../src/editor/zoom.ts";

describe("designer zoom", () => {
  it("defaults to 125%", () => {
    assert.equal(DEFAULT_ZOOM, 125);
    assert.deepEqual([...ZOOM_LEVELS], [100, 125, 150]);
    assert.equal(zoomClass(125), "sod-zoom-125");
    assert.equal(zoomClass("fit"), "sod-zoom-fit");
  });

  it("ships CSS classes for each zoom level without relying on inline transforms", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    for (const level of [100, 125, 150, "fit"]) {
      assert.match(css, new RegExp(`sod-zoom-${level}`));
    }
    assert.match(css, /\.sod-block\.selected > \.sod-block-body\{[^}]*box-shadow/);
  });
});
