import assert from "node:assert/strict";
import test from "node:test";
import {
  blankDocument,
  loadDocument,
  saveDocument,
  starterById,
} from "../dist/signops-designer.mjs";

test("parse accepts a starter document and round-trips JSON", () => {
  const doc = starterById("classic");
  const loaded = loadDocument(saveDocument(doc));
  assert.equal(loaded.schemaVersion, 1);
  assert.equal(loaded.name, "Classic details");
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
        schemaVersion: 1,
        id: "x",
        name: "x",
        brandKitId: "northline",
        newMessage: [{ id: "b1", type: "script", style: {} }],
        reply: [],
        updatedAt: "2026-12-29T00:00:00.000Z",
      }),
    /Unknown block type/,
  );
});

test("blank document starts with an empty new-message tree and a reply tree", () => {
  const doc = blankDocument("Draft");
  assert.equal(doc.name, "Draft");
  assert.equal(doc.newMessage.length, 0);
  assert.ok(doc.reply.length > 0);
});
