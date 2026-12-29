import { newId } from "./ids.ts";
import { defaultSpacing, defaultVisibility } from "./style.ts";
import type {
  Block,
  LayoutColumn,
  LayoutRow,
  VAlign,
  WidthPreset,
} from "./types.ts";

export const WIDTH_PRESETS: Record<WidthPreset, number[]> = {
  "1": [100],
  "1:1": [50, 50],
  "1:2": [33, 67],
  "2:1": [67, 33],
  "1:1:1": [34, 33, 33],
  "1:1:1:1": [25, 25, 25, 25],
};

export function normalizeWidths(widths: number[]): number[] {
  const count = Math.min(4, Math.max(1, widths.length));
  const sliced = widths.slice(0, count).map((width) => (Number.isFinite(width) ? Math.max(8, width) : 100 / count));
  const total = sliced.reduce((sum, width) => sum + width, 0) || count;
  const scaled = sliced.map((width) => Math.round((width / total) * 100));
  const drift = 100 - scaled.reduce((sum, width) => sum + width, 0);
  scaled[scaled.length - 1] = (scaled[scaled.length - 1] ?? 0) + drift;
  return scaled;
}

export function createColumn(blocks: Block[] = [], width = 100): LayoutColumn {
  return {
    id: newId("col"),
    width,
    blocks,
    spacing: defaultSpacing(),
    background: "",
    borderWidth: 0,
    borderColor: "",
    valign: "top",
  };
}

export function createRow(columns: LayoutColumn[], valign: VAlign = "top"): LayoutRow {
  const widths = normalizeWidths(columns.map((column) => column.width));
  return {
    id: newId("row"),
    columns: columns.map((column, index) => ({ ...column, width: widths[index] ?? column.width })),
    valign,
    gap: 12,
    spacing: defaultSpacing(),
    background: "",
    borderWidth: 0,
    borderColor: "",
    visibility: defaultVisibility(),
  };
}

export function rowFromBlocks(blocks: Block[]): LayoutRow {
  return createRow([createColumn(blocks, 100)]);
}

export function applyWidthPreset(row: LayoutRow, preset: WidthPreset): LayoutRow {
  const widths = WIDTH_PRESETS[preset];
  const columns = widths.map((width, index) => {
    const existing = row.columns[index];
    if (existing) return { ...existing, width };
    return createColumn([], width);
  });
  const overflow = row.columns.slice(widths.length).flatMap((column) => column.blocks);
  const last = columns[columns.length - 1];
  if (overflow.length && last) {
    columns[columns.length - 1] = { ...last, blocks: [...last.blocks, ...overflow] };
  }
  return { ...row, columns: distributeEmptyColumns(columns) };
}

function distributeEmptyColumns(columns: LayoutColumn[]): LayoutColumn[] {
  if (columns.length < 2 || !columns.some((column) => column.blocks.length === 0)) return columns;
  const blocks = columns.flatMap((column) => column.blocks);
  if (blocks.length < 2) return columns;
  const next = columns.map((column) => ({ ...column, blocks: [] as Block[] }));
  blocks.forEach((block, index) => {
    const slot = Math.min(next.length - 1, Math.floor((index * next.length) / blocks.length));
    next[slot]?.blocks.push(block);
  });
  return next;
}

export function walkBlocks(rows: LayoutRow[], visit: (block: Block, row: LayoutRow, column: LayoutColumn) => void): void {
  for (const row of rows) {
    for (const column of row.columns) {
      for (const block of column.blocks) visit(block, row, column);
    }
  }
}

export function findBlock(rows: LayoutRow[], id: string): Block | null {
  let found: Block | null = null;
  walkBlocks(rows, (block) => {
    if (block.id === id) found = block;
  });
  return found;
}

export function findRow(rows: LayoutRow[], id: string): LayoutRow | null {
  return rows.find((row) => row.id === id) ?? null;
}

export function findColumn(rows: LayoutRow[], id: string): { row: LayoutRow; column: LayoutColumn } | null {
  for (const row of rows) {
    const column = row.columns.find((item) => item.id === id);
    if (column) return { row, column };
  }
  return null;
}

export function locateBlock(
  rows: LayoutRow[],
  id: string,
): { rowIndex: number; columnIndex: number; blockIndex: number } | null {
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    if (!row) continue;
    for (let columnIndex = 0; columnIndex < row.columns.length; columnIndex += 1) {
      const column = row.columns[columnIndex];
      if (!column) continue;
      const blockIndex = column.blocks.findIndex((block) => block.id === id);
      if (blockIndex >= 0) return { rowIndex, columnIndex, blockIndex };
    }
  }
  return null;
}

export function firstBlockId(rows: LayoutRow[]): string | null {
  for (const row of rows) {
    for (const column of row.columns) {
      const block = column.blocks[0];
      if (block) return block.id;
    }
  }
  return null;
}
