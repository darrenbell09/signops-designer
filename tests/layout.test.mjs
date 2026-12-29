import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  addColumn,
  duplicateRow,
  loadDocument,
  moveRow,
  placeBlock,
  renderSignature,
  setColumnWidths,
  setRowPreset,
  starterById,
} from "../dist/signops-designer.mjs";

test("layout HTML uses nested presentation tables and column widths", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /role="presentation"/);
  assert.match(html, /width="320"/);
  assert.match(html, /valign="top"/);
  const tables = html.match(/<table/g) ?? [];
  assert.ok(tables.length >= 4);
  assert.doesNotMatch(html, /display:\s*flex/);
  assert.doesNotMatch(html, /display:\s*grid/);
  assert.match(html, /<td width="\d+" valign="top"/);
});

test("beside drop creates a second column in the same row", () => {
  const doc = starterById("classic");
  const logo = doc.newMessage[0]?.columns[0]?.blocks[0];
  const photo = doc.newMessage[1]?.columns[0]?.blocks[0];
  assert.ok(logo && photo && photo.type === "photo");
  const rows = placeBlock(doc.newMessage, { ...photo, id: "drop-photo" }, { kind: "beside", blockId: logo.id, side: "left" });
  assert.equal(rows[0]?.columns.length, 2);
  assert.equal(rows[0]?.columns[0]?.blocks[0]?.type, "photo");
  assert.equal(rows[0]?.columns[1]?.blocks[0]?.type, "logo");
});

test("width presets and divider widths stay within the row", () => {
  const doc = starterById("classic");
  const split = doc.newMessage.find((row) => row.columns.length === 2);
  assert.ok(split);
  const preset = setRowPreset(doc.newMessage, split.id, "1:2");
  const next = preset.find((row) => row.id === split.id);
  assert.deepEqual(next?.columns.map((column) => column.width), [33, 67]);
  const resized = setColumnWidths(preset, split.id, [40, 60]);
  assert.deepEqual(resized.find((row) => row.id === split.id)?.columns.map((column) => column.width), [40, 60]);
});

test("rows can be reordered and duplicated", () => {
  const doc = starterById("classic");
  const first = doc.newMessage[0];
  assert.ok(first);
  const moved = moveRow(doc.newMessage, first.id, 2);
  assert.equal(moved[2]?.id, first.id);
  const copied = duplicateRow(doc.newMessage, first.id);
  assert.equal(copied.length, doc.newMessage.length + 1);
  assert.notEqual(copied[1]?.id, first.id);
});

test("hide on mobile omits a block only in the mobile render", () => {
  const doc = starterById("minimal");
  const block = doc.newMessage[0]?.columns[0]?.blocks[0];
  assert.ok(block);
  block.visibility.hideOnMobile = true;
  const desktop = renderSignature({ document: doc, person: SAMPLE_PERSON, brand: SAMPLE_BRAND });
  const mobileDoc = loadDocument(doc);
  const mobileBlock = mobileDoc.newMessage[0]?.columns[0]?.blocks[0];
  assert.ok(mobileBlock);
  mobileBlock.visibility.hideOnMobile = true;
  const mobile = renderSignature({
    document: mobileDoc,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    mobile: true,
  });
  assert.match(desktop.html, /Maya Lin/);
  assert.doesNotMatch(mobile.html, /Maya Lin/);
});

test("beside drop on a middle block keeps every existing block", () => {
  const doc = starterById("classic");
  const title = doc.newMessage[1]?.columns[1]?.blocks[1];
  const logo = doc.newMessage[0]?.columns[0]?.blocks[0];
  assert.ok(title && logo);
  const rows = placeBlock(doc.newMessage, { ...logo, id: "drop-logo" }, { kind: "beside", blockId: title.id, side: "right" });
  const types = rows.flatMap((row) => row.columns.flatMap((column) => column.blocks.map((block) => block.type)));
  assert.ok(types.includes("contact"));
  assert.equal(types.filter((type) => type === "logo").length, 2);
  assert.ok(rows.every((row) => row.columns.length <= 4));
});

test("moving a block into an empty column keeps the block", () => {
  const doc = starterById("classic");
  const photo = doc.newMessage[1]?.columns[0]?.blocks[0];
  const row = doc.newMessage[1];
  assert.ok(photo && row);
  const withEmpty = addColumn(doc.newMessage, row.id);
  const empty = withEmpty[1]?.columns[2];
  assert.ok(empty);
  const rows = placeBlock(withEmpty, photo, { kind: "stack", columnId: empty.id, index: 0 });
  assert.equal(rows[1]?.columns.some((column) => column.blocks.some((block) => block.id === photo.id)), true);
});

test("dropping a block onto its own column keeps the block", () => {
  const doc = starterById("classic");
  const photo = doc.newMessage[1]?.columns[0]?.blocks[0];
  const column = doc.newMessage[1]?.columns[0];
  assert.ok(photo && column);
  const rows = placeBlock(doc.newMessage, photo, { kind: "stack", columnId: column.id, index: 1 });
  assert.equal(rows[1]?.columns[0]?.blocks[0]?.id, photo.id);
});

test("same-column downward drop lands after the target block", () => {
  const doc = starterById("classic");
  const name = doc.newMessage[1]?.columns[1]?.blocks[0];
  const title = doc.newMessage[1]?.columns[1]?.blocks[1];
  const contact = doc.newMessage[1]?.columns[1]?.blocks[2];
  const column = doc.newMessage[1]?.columns[1];
  assert.ok(name && title && contact && column);
  const rows = placeBlock(doc.newMessage, name, { kind: "stack", columnId: column.id, index: 2 });
  assert.deepEqual(rows[1]?.columns[1]?.blocks.map((block) => block.id), [title.id, name.id, contact.id]);
});

test("inline text edits survive a save round trip", () => {
  const doc = starterById("minimal");
  const block = doc.newMessage[0]?.columns[0]?.blocks[0];
  assert.ok(block && block.type === "text");
  block.content = "Edited {{display_name}}";
  const loaded = loadDocument(doc);
  const saved = loaded.newMessage[0]?.columns[0]?.blocks[0];
  assert.equal(saved && saved.type === "text" ? saved.content : "", "Edited {{display_name}}");
  const { html } = renderSignature({ document: loaded, person: SAMPLE_PERSON, brand: SAMPLE_BRAND });
  assert.match(html, /Edited Maya Lin/);
});
