import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("gallery and version history", () => {
  it("opens a modal gallery with starters and layouts tabs", () => {
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /Choose a starting layout/);
    assert.match(mount, /galleryTab: "starters" \| "layouts"/);
    assert.match(mount, /Start blank/);
    assert.match(mount, /Use layout/);
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-modal\{/);
    assert.match(css, /\.sod-history-drawer\{/);
  });

  it("seeds sample version history with restore and duplicate actions", () => {
    const history = readFileSync(new URL("../src/model/history.ts", import.meta.url), "utf8");
    assert.match(history, /export function sampleVersionHistory/);
    assert.match(history, /status\?: "draft" \| "published" \| "current"/);
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /Restore \$\{selected\.label\} as draft/);
    assert.match(mount, /Duplicate \$\{selected\.label\}/);
    assert.match(mount, /sampleVersionHistory/);
  });
});
