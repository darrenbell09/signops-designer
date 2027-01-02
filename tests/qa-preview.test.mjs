import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { contrastRatio, ensureDarkContrast } from "../src/model/darkMode.ts";
import { STARTERS, starterPreview } from "../src/model/starters.ts";
import { renderHtml, renderRows } from "../src/render/html.ts";
import { sanitizeHtml } from "../src/sanitize/html.ts";

describe("preview QA regressions", () => {
  it("renders logo-beside-details text and social icons inside their columns", () => {
    const starter = STARTERS.find((item) => item.id === "logo-left");
    assert.ok(starter);
    const preview = starterPreview("logo-left");
    const html = renderRows(starter.document.newMessage, {
      person: preview.person,
      brand: preview.brand,
      variant: "newMessage",
      width: 560,
    });
    assert.match(html, /Swiftlane/);
    assert.match(html, /Local delivery/);
    assert.match(html, /Omar Haddad/);
    assert.match(html, /social\/white\/linkedin\.png/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /columnPixelWidths/);
    assert.match(canvas, /width: Math\.max\(40, columnWidth\)/);
    assert.match(canvas, /columnPreview: true/);
    const column = renderRows(
      [{ ...starter.document.newMessage[0], columns: [{ ...starter.document.newMessage[0].columns[0], blocks: [starter.document.newMessage[0].columns[0].blocks[1]] }] }],
      { person: preview.person, brand: preview.brand, variant: "newMessage", width: 130, columnPreview: true },
    );
    assert.match(column, /width="130"/);
    assert.match(column, /Swiftlane/);
  });

  it("keeps every starter's visible text in the rendered signature", () => {
    for (const starter of STARTERS) {
      if (starter.id === "blank") continue;
      const preview = starterPreview(starter.id);
      const html = renderHtml(starter.document, { person: preview.person, brand: preview.brand, variant: "newMessage" });
      assert.match(html, new RegExp(preview.person.display_name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), starter.id);
      assert.doesNotMatch(html, /We&amp;#39;re/, starter.id);
    }
  });

  it("does not double-escape banner alt text", () => {
    const html = renderHtml(STARTERS.find((item) => item.id === "promo").document, {
      person: starterPreview("promo").person,
      brand: starterPreview("promo").brand,
      variant: "newMessage",
    });
    assert.match(html, /alt="We&#39;re hiring\. Come and join us\."/);
    assert.doesNotMatch(html, /We&amp;#39;re/);
    assert.equal(sanitizeHtml('<img src="./assets/banners/fieldstone.jpg" alt="We&#39;re hiring" />').includes("We&#39;re hiring"), true);
  });

  it("raises dark preview text to WCAG AA on the dark surface", () => {
    const raised = ensureDarkContrast("#0C3F4A");
    assert.ok(contrastRatio(raised, "#1C2426") >= 4.5);
    const preview = starterPreview("classic");
    const html = renderHtml(STARTERS.find((item) => item.id === "classic").document, {
      person: preview.person,
      brand: preview.brand,
      variant: "newMessage",
      appearance: "dark",
    });
    assert.match(html, /Bright Harbor/);
    assert.doesNotMatch(html, /color:#0C3F4A/i);
  });

  it("stacks mobile columns and keeps the centered contact rows readable", () => {
    const classic = STARTERS.find((item) => item.id === "classic");
    const preview = starterPreview("classic");
    const mobile = renderHtml(classic.document, {
      person: preview.person,
      brand: preview.brand,
      variant: "newMessage",
      mobile: true,
      width: 360,
    });
    assert.match(mobile, /Julia Tan/);
    assert.match(mobile, /padding-top:8px/);
    const centered = STARTERS.find((item) => item.id === "centered");
    const contact = centered.document.newMessage[0].columns[0].blocks.find((block) => block.type === "contact");
    assert.equal(contact.layout, "stack");
    const divider = centered.document.newMessage[0].columns[0].blocks.find((block) => block.type === "divider");
    assert.ok(divider.widthPercent >= 40);
  });

  it("clears drag state and keeps layout changes undoable", () => {
    const drag = readFileSync(new URL("../src/editor/pointerDrag.ts", import.meta.url), "utf8");
    const mount = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
    const inspector = readFileSync(new URL("../src/editor/inspector.ts", import.meta.url), "utf8");
    assert.match(drag, /export function clearDesignerDrag/);
    assert.match(drag, /pointercancel/);
    assert.match(drag, /Escape/);
    assert.match(drag, /htmlDrop/);
    const canvas = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
    assert.match(canvas, /dropAlreadyHandled/);
    assert.match(canvas, /keepImages/);
    assert.match(mount, /pushHistory\(history, \{ \.\.\.cloneDocument\(starter\.document\)/);
    assert.match(mount, /Replace this design with the selected layout/);
    assert.match(mount, /target\.select\(\)/);
    assert.match(mount, /Copied \$\{token\.label\}/);
    assert.match(inspector, /gap = base && !\/\\s\$\/\.test\(base\)/);
    assert.match(inspector, /sod-fields-used/);
  });
});
