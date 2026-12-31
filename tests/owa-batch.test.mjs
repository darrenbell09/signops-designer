import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { isPlaceholderName } from "../src/editor/names.ts";
import { SAMPLE_PERSON } from "../src/model/tokens.ts";

describe("OWA designer batch", () => {
  it("makes the template title inline-editable and prompts for placeholder names", () => {
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /sod-name-input/);
    assert.match(mount, /maxlength: "200"/);
    assert.match(mount, /Click to rename/);
    assert.match(mount, /Name this template/);
    assert.match(mount, /isPlaceholderName/);
    assert.match(mount, /Template saved\./);
    assert.match(mount, /sod-badge-ok sod-published/);
    assert.match(mount, /options\.published === true/);
    assert.match(mount, /onClassic\?:/);
    assert.match(mount, /options\.onClose\?\.\(\)/);
    // Publish keeps its visible label; an upward data-hint tooltip clips under .sod-root overflow.
    assert.doesNotMatch(mount, /"data-hint": "Publish"/);
    assert.equal(isPlaceholderName("New template"), true);
    assert.equal(isPlaceholderName("Signature"), true);
    assert.equal(isPlaceholderName("Classic details"), false);
    assert.equal(isPlaceholderName(""), true);
    assert.equal(isPlaceholderName("Q1 partner signature"), false);
  });

  it("keeps canvas notes accurate and labels hardcoded sample people", () => {
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /Outlook desktop simulation\. Tables and fixed widths only\./);
    assert.doesNotMatch(canvas, /Preview sent email/);
    assert.match(canvas, /sample data/);
    assert.match(canvas, /samplePerson/);
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    assert.match(mount, /sample data/);
    assert.equal(SAMPLE_PERSON.display_name, "Nia Voss");
    assert.equal(SAMPLE_PERSON.job_title, "VP Engineering");
  });

  it("paints row backgrounds on the canvas and keeps selected bodies clear", () => {
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /has-bg/);
    assert.match(canvas, /wrap\.style\.background = row\.background/);
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-layout-row\.has-bg \.sod-block\.selected > \.sod-block-body\{background:transparent\}/);
  });

  it("adds a CSP-safe custom hex colour field beside brand swatches", () => {
    const picker = readFileSync(new URL("../src/editor/colorPicker.ts", import.meta.url), "utf8");
    assert.match(picker, /createElementNS/);
    assert.match(picker, /addEventListener\("change"/);
    assert.match(picker, /Custom hex color/);
    assert.doesNotMatch(picker, /onclick=/);
    const inspector = readFileSync(new URL("../src/editor/inspector.ts", import.meta.url), "utf8");
    assert.match(inspector, /colorPicker\(brand, selected\.style\.color/);
  });

  it("opens host More menus below the trigger", () => {
    const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
    assert.match(css, /\.sod-host-more\[open\] > :not\(summary\)\{[^}]*top:calc\(100% \+ 4px\)/);
  });
});
