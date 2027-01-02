import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  DEFAULT_ZOOM,
  ZOOM_LEVELS,
  ZOOM_STORAGE_KEY,
  parseStoredZoom,
  readStoredZoom,
  storeZoom,
  zoomClass,
} from "../src/editor/zoom.ts";

describe("designer zoom", () => {
  it("defaults to Fit so the canvas uses the available space", () => {
    assert.equal(DEFAULT_ZOOM, "fit");
    assert.deepEqual([...ZOOM_LEVELS], [100, 125, 150]);
    assert.equal(zoomClass(125), "sod-zoom-125");
    assert.equal(zoomClass("fit"), "sod-zoom-fit");
  });

  it("ships CSS classes for each zoom level without relying on inline transforms", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    for (const level of [100, 125, 150, "fit"]) {
      assert.match(css, new RegExp(`sod-zoom-${level}`));
    }
    assert.match(css, /\.sod-block\.selected > \.sod-block-body\{[^}]*outline:2px solid/);
  });

  it("clips the scaled stage so side panes stay clickable and zoom stays visible", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-root\{[^}]*height:100%/);
    assert.match(css, /\.sod-grid\{[^}]*flex:1 1 auto;min-height:0/);
    assert.match(css, /\.sod-canvas\{[^}]*overflow:hidden/);
    assert.match(css, /\.sod-canvas-scroll\{[^}]*overflow:auto/);
    assert.match(css, /\.sod-pane\{[^}]*z-index:3/);
    assert.match(css, /\.sod-stage-sizer\{/);
    assert.match(css, /\.sod-zoom-125 \.sod-stage\{transform:scale\(1\.25\);transform-origin:top center;width:max-content\}/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /sod-canvas-scroll/);
    const preview = readFileSync(new URL("../src/editor/fitPreview.ts", import.meta.url), "utf8");
    assert.match(preview, /export function expandZoomScroll/);
    assert.match(preview, /export function fitScale/);
    assert.match(preview, /export function sizeArtboard/);
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /expandZoomScroll/);
  });

  it("persists zoom in sessionStorage and restores it on mount", () => {
    assert.equal(ZOOM_STORAGE_KEY, "sod-zoom");
    assert.equal(parseStoredZoom(null), "fit");
    assert.equal(parseStoredZoom("150"), 150);
    assert.equal(parseStoredZoom("fit"), "fit");
    assert.equal(parseStoredZoom("nope"), "fit");
    const memory = new Map();
    const storage = {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => {
        memory.set(key, value);
      },
    };
    storeZoom(100, storage);
    assert.equal(readStoredZoom(storage), 100);
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /readStoredZoom/);
    assert.match(mount, /storeZoom/);
  });

  it("keeps selection chrome off the signature artwork", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-block\.sod-media\.selected\{padding-top:0\}/);
    assert.doesNotMatch(css, /\.sod-block-tag/);
    assert.match(canvas, /sod-canvas-actions/);
    assert.match(canvas, /pane\.append\(bar\)/);
    assert.doesNotMatch(canvas, /host\.append\(selectionBar/);
    assert.doesNotMatch(canvas, /sod-block-tag/);
  });
});
