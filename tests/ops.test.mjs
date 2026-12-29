import assert from "node:assert/strict";
import test from "node:test";
import {
  duplicateBlock,
  moveBlock,
  removeBlock,
  siblingIndex,
  starterById,
} from "../dist/signops-designer.mjs";

function classicTree() {
  return starterById("classic").newMessage;
}

test("nested column blocks can be reordered, duplicated, and removed", () => {
  const tree = classicTree();
  const columns = tree.find((block) => block.type === "columns");
  assert.ok(columns && columns.type === "columns");
  const right = columns.columns[1];
  assert.equal(right.map((block) => block.type).join(","), "text,text,contact");
  assert.equal(siblingIndex(tree, "c_title"), 1);

  const moved = moveBlock(tree, "c_title", 0);
  const movedColumns = moved.find((block) => block.type === "columns");
  assert.ok(movedColumns && movedColumns.type === "columns");
  assert.equal(movedColumns.columns[1][0]?.id, "c_title");

  const duplicated = duplicateBlock(tree, "c_name");
  const duplicatedColumns = duplicated.find((block) => block.type === "columns");
  assert.ok(duplicatedColumns && duplicatedColumns.type === "columns");
  assert.equal(duplicatedColumns.columns[1].length, 4);
  assert.equal(duplicatedColumns.columns[1][0]?.id, "c_name");
  assert.notEqual(duplicatedColumns.columns[1][1]?.id, "c_name");

  const removed = removeBlock(tree, "c_photo");
  const removedColumns = removed.find((block) => block.type === "columns");
  assert.ok(removedColumns && removedColumns.type === "columns");
  assert.equal(removedColumns.columns[0].length, 0);
});
