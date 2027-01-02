import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  STARTERS,
  placeBlock,
  renderSignature,
  starterById,
} from "../dist/signops-designer.mjs";

function assertEmailSafe(html, label) {
  assert.match(html, /<table[^>]*role="presentation"/, label);
  assert.match(html, /width="560"/, label);
  assert.doesNotMatch(html, /<script/i, label);
  assert.doesNotMatch(html, /display:\s*flex/i, label);
  assert.doesNotMatch(html, /display:\s*grid/i, label);
  assert.doesNotMatch(html, /position:\s*absolute/i, label);
  assert.doesNotMatch(html, /\son[a-z]+=/i, label);
  assert.doesNotMatch(html, /javascript:/i, label);
}

test("every starter renders Outlook-safe HTML for new mail and reply", () => {
  for (const starter of STARTERS) {
    for (const variant of ["newMessage", "reply"]) {
      const { html, text } = renderSignature({
        document: starter.document,
        person: SAMPLE_PERSON,
        brand: SAMPLE_BRAND,
        variant,
      });
      assertEmailSafe(html, `${starter.id} ${variant}`);
      assert.equal(typeof text, "string");
    }
  }
});

test("starters vary structure, not only colour", () => {
  const signatures = STARTERS.filter((item) => item.id !== "blank").map((starter) => {
    const rows = starter.document.newMessage;
    return rows
      .map((row) => `${row.columns.length}:${row.columns.map((column) => column.blocks.map((block) => block.type).join("+")).join("|")}`)
      .join("/");
  });
  assert.equal(new Set(signatures).size, signatures.length);
});

test("starter previews use distinct sample companies and people", () => {
  const people = STARTERS.filter((item) => item.id !== "blank").map((item) => item.previewPerson?.display_name);
  const companies = STARTERS.filter((item) => item.id !== "blank").map((item) => item.previewBrand?.company);
  assert.equal(new Set(people).size, people.length);
  assert.equal(new Set(companies).size, companies.length);
  assert.ok(people.every(Boolean));
  assert.ok(companies.every(Boolean));
});

test("classic contact icons render hosted glyphs", () => {
  const starter = STARTERS.find((item) => item.id === "classic");
  assert.ok(starter?.previewPerson && starter.previewBrand);
  const { html } = renderSignature({
    document: starter.document,
    person: starter.previewPerson,
    brand: starter.previewBrand,
  });
  assert.match(html, /assets\/contact\/email\.png/);
  assert.match(html, /assets\/contact\/phone\.png/);
  assert.match(html, /assets\/people\/julia-tan\.jpg/);
  assert.doesNotMatch(html, /• /);
  assert.doesNotMatch(html, />E /);
  assert.doesNotMatch(html, />P /);
});

test("hairline accent columns stay two pixels wide", () => {
  const starter = STARTERS.find((item) => item.id === "logo-left");
  assert.ok(starter?.previewPerson && starter.previewBrand);
  const { html } = renderSignature({
    document: starter.document,
    person: starter.previewPerson,
    brand: starter.previewBrand,
  });
  assert.match(html, /width="2"[^>]*background:#FFD166/);
});

test("centered starter keeps the wordmark and rule centered", () => {
  const starter = STARTERS.find((item) => item.id === "centered");
  assert.ok(starter?.previewPerson && starter.previewBrand);
  const { html } = renderSignature({
    document: starter.document,
    person: starter.previewPerson,
    brand: starter.previewBrand,
  });
  assert.match(html, /align="center"/);
  assert.match(html, /larkspur\.svg/);
  assert.match(html, /margin:0 auto/);
});

test("starter previews resolve tokens and show contact icons", () => {
  for (const starter of STARTERS) {
    if (!starter.previewPerson || !starter.previewBrand) continue;
    const { html } = renderSignature({
      document: starter.document,
      person: starter.previewPerson,
      brand: starter.previewBrand,
    });
    assert.doesNotMatch(html, /\{\{/, starter.id);
    const contact = starter.document.newMessage
      .flatMap((row) => row.columns.flatMap((column) => column.blocks))
      .find((block) => block.type === "contact");
    if (contact?.type === "contact" && contact.icons) {
      assert.match(html, /assets\/contact\/(?:email|phone|mobile|website)\.png/, starter.id);
    }
  }
});

test("freeform side-by-side and stacked layouts stay email-safe", () => {
  const source = starterById("classic");
  const blocks = source.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks));
  const photo = blocks.find((block) => block.type === "photo");
  const name = blocks.find((block) => block.type === "text" && block.content === "{{display_name}}");
  const contact = blocks.find((block) => block.type === "contact");
  const banner = blocks.find((block) => block.type === "banner");
  assert.ok(photo && name && contact && banner);
  let rows = starterById("blank").newMessage;
  rows = placeBlock(rows, { ...name, id: "free-name" }, { kind: "row", index: 0 });
  rows = placeBlock(rows, { ...photo, id: "free-photo" }, { kind: "beside", blockId: "free-name", side: "left" });
  rows = placeBlock(rows, { ...contact, id: "free-contact" }, { kind: "beside", blockId: "free-name", side: "right" });
  rows = placeBlock(rows, { ...banner, id: "free-banner" }, { kind: "row", index: rows.length });
  const { html } = renderSignature({
    document: { ...starterById("blank"), newMessage: rows },
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assertEmailSafe(html, "freeform");
  assert.match(html, /<td width="\d+" valign="top"/);
  const tables = html.match(/<table/g) ?? [];
  assert.ok(tables.length >= 3);
});
