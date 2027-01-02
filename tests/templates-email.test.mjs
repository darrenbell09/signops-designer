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
  assert.match(html, /width="320"/, label);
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

test("freeform side-by-side and stacked layouts stay email-safe", () => {
  const source = starterById("classic");
  const photo = source.newMessage[1]?.columns[0]?.blocks[0];
  const name = source.newMessage[1]?.columns[1]?.blocks[0];
  const contact = source.newMessage[1]?.columns[1]?.blocks[2];
  const banner = source.newMessage[2]?.columns[0]?.blocks.find((block) => block.type === "banner");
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
