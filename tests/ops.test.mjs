import assert from "node:assert/strict";
import test from "node:test";
import { starterById } from "../dist/signops-designer.mjs";

test("classic starter keeps a two-column identity row", () => {
  const rows = starterById("classic").newMessage;
  const split = rows.find((row) => row.columns.length === 2);
  assert.ok(split);
  assert.equal(split.columns[0]?.blocks[0]?.type, "photo");
  assert.equal(split.columns[1]?.blocks.map((block) => block.type).join(","), "text,text,divider,contact");
});
