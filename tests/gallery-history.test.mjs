import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("gallery and version history", () => {
  it("opens one gallery grid of starters and layouts", () => {
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /Choose a starting layout/);
    assert.match(mount, /starter:/);
    assert.match(mount, /layout:/);
    assert.doesNotMatch(mount, /galleryTab/);
    assert.doesNotMatch(mount, /Start blank/);
    assert.match(mount, /Use layout/);
    assert.match(mount, /sod-modal-x/);
    assert.match(mount, /sod-modal-footer/);
    assert.match(mount, /galleryPlaceholders/);
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-modal\{/);
    assert.match(css, /\.sod-modal-footer\{[^}]*position:sticky/);
    assert.match(css, /\.sod-modal-body\{[^}]*overflow:auto/);
    assert.match(css, /\.sod-history-drawer\{/);
  });

  it("seeds sample version history with restore and duplicate actions", () => {
    const history = readFileSync(new URL("../src/model/history.ts", import.meta.url), "utf8");
    assert.match(history, /export function sampleVersionHistory/);
    assert.match(history, /status\?: "draft" \| "published" \| "current"/);
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /Restore as draft/);
    assert.match(mount, /Duplicate current draft/);
    assert.match(mount, /Duplicate this version/);
    assert.match(mount, /selected\.status === "current"/);
    assert.match(mount, /selected\.status !== "current"/);
    assert.match(mount, /formatLocalTime/);
    assert.doesNotMatch(mount, /relativeTime/);
    assert.match(mount, /sampleVersionHistory/);
    const time = readFileSync(new URL("../src/editor/time.ts", import.meta.url), "utf8");
    assert.match(time, /toLocaleString/);
    assert.match(time, /timeZoneName:\s*"short"/);
    assert.doesNotMatch(time, /timeZone:\s*"UTC"/);
  });
});
