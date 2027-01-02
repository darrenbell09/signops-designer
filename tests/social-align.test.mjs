import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  STARTERS,
  renderSignature,
  starterById,
} from "../dist/signops-designer.mjs";

function socialBlocks(document) {
  return document.newMessage.flatMap((row) =>
    row.columns.flatMap((column, columnIndex) =>
      column.blocks
        .filter((block) => block.type === "social")
        .map((block) => ({ block, row, column, columnIndex, last: columnIndex === row.columns.length - 1 })),
    ),
  );
}

test("trailing social columns sit on the right edge and stay vertically centered", () => {
  const classic = starterById("classic");
  const row = classic.newMessage[1];
  assert.equal(row?.valign, "middle");
  assert.ok(row?.columns.every((column) => column.valign === "middle"));
  const social = row?.columns.at(-1)?.blocks.find((block) => block.type === "social");
  assert.equal(social?.style.align, "right");

  for (const starter of STARTERS) {
    for (const item of socialBlocks(starter.document)) {
      if (starter.id === "centered") {
        assert.equal(item.block.style.align, "center", starter.id);
        continue;
      }
      if (starter.id === "rail") {
        assert.equal(item.block.style.align, "center", starter.id);
        assert.equal(item.column.valign, "middle", starter.id);
        continue;
      }
      if (item.row.columns.length > 1 && item.last) {
        assert.equal(item.block.style.align, "right", `${starter.id} ${item.block.id}`);
        assert.equal(item.column.valign, "middle", `${starter.id} ${item.block.id}`);
        assert.equal(item.row.valign, "middle", `${starter.id} ${item.block.id}`);
      }
    }
  }
});

test("canvas preview keeps aligned nested tables on the chosen edge", () => {
  const css = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
  assert.match(css, /\.sod-mail-body td\[align="right"\] > table\{margin-left:auto;margin-right:0\}/);
  assert.match(css, /\.sod-layout-col\[data-valign="middle"\]\{justify-content:center\}/);
});

test("compiled Outlook HTML right-aligns and vertically centers trailing social icons", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /<td width="\d+" valign="middle"/);
  assert.match(html, /<td align="right" valign="middle"/);

  for (const starter of STARTERS.filter((item) => item.id !== "blank")) {
    const rendered = renderSignature({
      document: starter.document,
      person: starter.previewPerson ?? SAMPLE_PERSON,
      brand: starter.previewBrand ?? SAMPLE_BRAND,
    }).html;
    const trailing = socialBlocks(starter.document).some((item) => item.row.columns.length > 1 && item.last && item.block.style.align === "right");
    if (trailing) assert.match(rendered, /<td align="right" valign="middle"/, starter.id);
  }
});
