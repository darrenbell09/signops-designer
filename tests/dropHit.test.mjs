import assert from "node:assert/strict";
import test from "node:test";
import { resolveDropHit } from "../src/editor/dropHit.ts";

const block = {
  blockId: "b1",
  columnId: "c1",
  rowId: "r1",
  rowIndex: 0,
  columnIndex: 0,
  blockIndex: 0,
  columnCount: 1,
  rect: { left: 100, top: 100, right: 300, bottom: 160, width: 200, height: 60 },
};

const column = {
  columnId: "c1",
  rowId: "r1",
  rowIndex: 0,
  columnIndex: 0,
  blockCount: 1,
  rect: { left: 100, top: 100, right: 300, bottom: 160, width: 200, height: 60 },
};

const row = {
  rowId: "r1",
  rowIndex: 0,
  rect: { left: 80, top: 90, right: 320, bottom: 170, width: 240, height: 80 },
};

test("left edge of a block creates a left column drop", () => {
  const hit = resolveDropHit(110, 130, [block], [column], [row]);
  assert.deepEqual(hit.target, { kind: "beside", blockId: "b1", side: "left" });
  assert.equal(hit.guide, "left");
});

test("right edge of a block creates a right column drop", () => {
  const hit = resolveDropHit(290, 130, [block], [column], [row]);
  assert.deepEqual(hit.target, { kind: "beside", blockId: "b1", side: "right" });
  assert.equal(hit.guide, "right");
});

test("top of a block stacks above", () => {
  const hit = resolveDropHit(200, 108, [block], [column], [row]);
  assert.deepEqual(hit.target, { kind: "stack", columnId: "c1", index: 0 });
  assert.equal(hit.guide, "above");
});

test("gap below the last row inserts a new row", () => {
  const hit = resolveDropHit(200, 190, [block], [column], [row]);
  assert.equal(hit.target.kind, "row");
  assert.equal(hit.target.index, 1);
});
