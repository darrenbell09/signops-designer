import assert from "node:assert/strict";
import test from "node:test";
import { blankDocument, loadDocument, saveDocument, starterById } from "../dist/signops-designer.mjs";

test("parse accepts a starter document and round-trips JSON", () => {
  const doc = starterById("classic");
  const loaded = loadDocument(saveDocument(doc));
  assert.equal(loaded.schemaVersion, 2);
  assert.equal(loaded.name, "Portrait and campaign");
  assert.ok(loaded.newMessage.length > 0);
  assert.ok(loaded.reply.length > 0);
});

test("parse rejects an unknown schema version", () => {
  assert.throws(() => loadDocument({ schemaVersion: 99, newMessage: [], reply: [] }), /schemaVersion/);
});

test("parse rejects an unknown block type", () => {
  assert.throws(
    () =>
      loadDocument({
        schemaVersion: 2,
        id: "x",
        name: "x",
        brandKitId: "brightharbor",
        newMessage: [{ id: "r1", columns: [{ id: "c1", width: 100, blocks: [{ id: "b1", type: "script" }] }] }],
        reply: [],
        updatedAt: "2026-12-29T00:00:00.000Z",
      }),
    /Unknown block type/,
  );
});

test("schema version 1 documents migrate into rows", () => {
  const loaded = loadDocument({
    schemaVersion: 1,
    id: "legacy",
    name: "Legacy",
    brandKitId: "brightharbor",
    newMessage: [
      { id: "b1", type: "text", style: { bold: true }, content: "Hello" },
      {
        id: "cols",
        type: "columns",
        columns: [
          [{ id: "p1", type: "photo", size: 64 }],
          [{ id: "t1", type: "text", content: "Name" }],
        ],
      },
    ],
    reply: [],
    updatedAt: "2026-12-29T00:00:00.000Z",
  });
  assert.equal(loaded.schemaVersion, 2);
  assert.equal(loaded.newMessage.length, 2);
  assert.equal(loaded.newMessage[1]?.columns.length, 2);
  assert.equal(loaded.newMessage[0]?.columns[0]?.blocks[0]?.type, "text");
});

test("missing signature width loads as 560", () => {
  const loaded = loadDocument({
    schemaVersion: 2,
    id: "x",
    name: "x",
    brandKitId: "brightharbor",
    newMessage: [{ id: "r1", columns: [{ id: "c1", width: 100, blocks: [] }] }],
    reply: [],
    updatedAt: "2026-12-29T00:00:00.000Z",
  });
  assert.equal(loaded.width, 560);
  assert.equal(starterById("classic").width, 560);
});

test("blank document starts with one empty row", () => {
  const doc = blankDocument("Draft");
  assert.equal(doc.name, "Draft");
  assert.equal(doc.newMessage.length, 1);
  assert.equal(doc.newMessage[0]?.columns.length, 1);
  assert.equal(doc.newMessage[0]?.columns[0]?.blocks.length, 0);
  assert.equal(doc.reply.length, 1);
});

test("custom hex text colors round-trip and invalid colors fall back to ink", () => {
  const doc = starterById("minimal");
  const block = doc.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.type === "text");
  assert.ok(block && block.type === "text");
  block.style.color = "#1A2B3C";
  const loaded = loadDocument(saveDocument(doc));
  const saved = loaded.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.id === block.id);
  assert.equal(saved && saved.type === "text" ? saved.style.color : "", "#1A2B3C");

  const rejected = loadDocument({
    ...JSON.parse(saveDocument(doc)),
    newMessage: doc.newMessage.map((row) => ({
      ...row,
      columns: row.columns.map((column) => ({
        ...column,
        blocks: column.blocks.map((item) =>
          item.id === block.id ? { ...item, style: { ...item.style, color: "red" } } : item,
        ),
      })),
    })),
  });
  const fallback = rejected.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.id === block.id);
  assert.equal(fallback && fallback.type === "text" ? fallback.style.color : "", "ink");
});
