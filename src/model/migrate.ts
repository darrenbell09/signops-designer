import { createColumn, createRow, rowFromBlocks } from "./layout.ts";
import type { Block, LayoutRow } from "./types.ts";

export type LegacyNode = Block | { id: string; type: "columns"; columns: [LegacyNode[], LegacyNode[]] };

function isLegacyColumns(block: LegacyNode): block is Extract<LegacyNode, { type: "columns" }> {
  return block.type === "columns";
}

function flattenBlocks(blocks: LegacyNode[]): Block[] {
  const flat: Block[] = [];
  for (const block of blocks) {
    if (isLegacyColumns(block)) {
      flat.push(...flattenBlocks(block.columns[0]), ...flattenBlocks(block.columns[1]));
      continue;
    }
    flat.push(block);
  }
  return flat;
}

export function migrateLegacyTree(blocks: LegacyNode[]): LayoutRow[] {
  const rows: LayoutRow[] = [];
  for (const block of blocks) {
    if (!isLegacyColumns(block)) {
      rows.push(rowFromBlocks([block]));
      continue;
    }
    rows.push(createRow([createColumn(flattenBlocks(block.columns[0]), 40), createColumn(flattenBlocks(block.columns[1]), 60)]));
  }
  return rows;
}
