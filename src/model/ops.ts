import { newId } from "./ids.ts";
import {
  applyWidthPreset,
  createColumn,
  createRow,
  findBlock,
  locateBlock,
  normalizeWidths,
  rowFromBlocks,
} from "./layout.ts";
import { defaultSocialItems } from "./social.ts";
import { defaultSpacing, defaultStyle, defaultVisibility } from "./style.ts";
import type {
  Block,
  BlockType,
  DropTarget,
  LayoutColumn,
  LayoutRow,
  SignatureDocument,
  WidthPreset,
} from "./types.ts";

export { findBlock, locateBlock };

export function createBlock(type: BlockType): Block {
  const id = newId();
  const base = {
    id,
    style: defaultStyle(),
    spacing: defaultSpacing(),
    visibility: defaultVisibility(),
  };
  switch (type) {
    case "logo":
      return { ...base, type, width: 52, href: "{{website_url}}", source: "brand", src: "", radius: 0, alt: "" };
    case "photo":
      return { ...base, type, size: 72, source: "person", src: "", radius: 0, alt: "", href: "" };
    case "text":
      return { ...base, type, style: defaultStyle({ bold: true, fontSize: 15 }), content: "{{display_name}}" };
    case "contact":
      return {
        ...base,
        type,
        style: defaultStyle({ color: "muted", fontSize: 12 }),
        fields: ["email", "phone", "mobile"],
        separator: " · ",
        layout: "inline",
        icons: false,
        labelStyle: "none",
      };
    case "social":
      return { ...base, type, networks: defaultSocialItems(), iconStyle: "brand", size: 26, color: "ink", iconGap: 6 };
    case "banner":
      return {
        ...base,
        type,
        mode: "button",
        label: "Book a briefing",
        href: "{{website_url}}",
        imageUrl: "",
        background: "primary",
        color: "ink",
        padX: 12,
        padY: 8,
      };
    case "legal":
      return { ...base, type, style: defaultStyle({ color: "muted", fontSize: 11 }), content: "{{brand_name}} · confidential" };
    case "divider":
      return { ...base, type, lineStyle: "solid", thickness: 2, widthPercent: 100 };
    case "spacer":
      return { ...base, type, height: 12 };
    default: {
      const exhaustive: never = type;
      throw new Error(`Unhandled block type: ${String(exhaustive)}`);
    }
  }
}

function mapBlocks(rows: LayoutRow[], fn: (block: Block) => Block | null): LayoutRow[] {
  return rows.map((row) => ({
    ...row,
    columns: row.columns.map((column) => ({
      ...column,
      blocks: column.blocks.flatMap((block) => {
        const next = fn(block);
        return next ? [next] : [];
      }),
    })),
  }));
}

export function updateBlock(rows: LayoutRow[], id: string, patch: Partial<Block>): LayoutRow[] {
  return mapBlocks(rows, (block) => {
    if (block.id !== id) return block;
    return { ...block, ...patch, id: block.id, type: block.type } as Block;
  });
}

export function updateRow(rows: LayoutRow[], id: string, patch: Partial<LayoutRow>): LayoutRow[] {
  return rows.map((row) => (row.id === id ? { ...row, ...patch, id: row.id, columns: patch.columns ?? row.columns } : row));
}

export function updateColumn(rows: LayoutRow[], id: string, patch: Partial<LayoutColumn>): LayoutRow[] {
  return rows.map((row) => ({
    ...row,
    columns: row.columns.map((column) => (column.id === id ? { ...column, ...patch, id: column.id, blocks: patch.blocks ?? column.blocks } : column)),
  }));
}

function reidentifyBlock(block: Block): Block {
  return { ...block, id: newId() };
}

function reidentifyRow(row: LayoutRow): LayoutRow {
  return {
    ...row,
    id: newId("row"),
    columns: row.columns.map((column) => ({
      ...column,
      id: newId("col"),
      blocks: column.blocks.map(reidentifyBlock),
    })),
  };
}

function removeBlockFromRows(rows: LayoutRow[], id: string): { rows: LayoutRow[]; block: Block | null } {
  let taken: Block | null = null;
  const next = rows.map((row) => ({
    ...row,
    columns: row.columns.map((column) => ({
      ...column,
      blocks: column.blocks.filter((block) => {
        if (block.id !== id) return true;
        taken = block;
        return false;
      }),
    })),
  }));
  return { rows: pruneEmpty(next), block: taken };
}

function pruneEmpty(rows: LayoutRow[]): LayoutRow[] {
  return rows.filter((row) => row.columns.some((column) => column.blocks.length > 0));
}

export function removeBlock(rows: LayoutRow[], id: string): LayoutRow[] {
  return removeBlockFromRows(rows, id).rows;
}

export function insertBlock(rows: LayoutRow[], block: Block, target: DropTarget): LayoutRow[] {
  switch (target.kind) {
    case "row": {
      const next = [...rows];
      next.splice(Math.max(0, Math.min(target.index, next.length)), 0, rowFromBlocks([block]));
      return next;
    }
    case "stack": {
      return rows.map((row) => ({
        ...row,
        columns: row.columns.map((column) => {
          if (column.id !== target.columnId) return column;
          const blocks = [...column.blocks];
          blocks.splice(Math.max(0, Math.min(target.index, blocks.length)), 0, block);
          return { ...column, blocks };
        }),
      }));
    }
    case "beside": {
      const at = locateBlock(rows, target.blockId);
      if (!at) return insertBlock(rows, block, { kind: "row", index: rows.length });
      return rows.map((row, rowIndex) => {
        if (rowIndex !== at.rowIndex) return row;
        if (row.columns.length >= 4) {
          const column = row.columns[at.columnIndex];
          if (!column) return row;
          const blocks = [...column.blocks];
          blocks.splice(target.side === "left" ? at.blockIndex : at.blockIndex + 1, 0, block);
          return {
            ...row,
            columns: row.columns.map((item, index) => (index === at.columnIndex ? { ...item, blocks } : item)),
          };
        }
        const column = row.columns[at.columnIndex];
        if (!column) return row;
        const moving = column.blocks[at.blockIndex];
        if (!moving) return row;
        const before = column.blocks.slice(0, at.blockIndex);
        const after = column.blocks.slice(at.blockIndex + 1);
        const leftBlocks = target.side === "left" ? [block] : [moving];
        const rightBlocks = target.side === "left" ? [moving] : [block];
        const replacement: LayoutColumn[] = [];
        if (before.length) replacement.push({ ...column, id: newId("col"), blocks: before });
        replacement.push(createColumn(leftBlocks, 50), createColumn(rightBlocks, 50));
        if (after.length) replacement.push({ ...column, id: newId("col"), blocks: after });
        const merged = [...row.columns.slice(0, at.columnIndex), ...replacement, ...row.columns.slice(at.columnIndex + 1)];
        if (merged.length > 4) {
          const blocks = [...column.blocks];
          blocks.splice(target.side === "left" ? at.blockIndex : at.blockIndex + 1, 0, block);
          return {
            ...row,
            columns: row.columns.map((item, index) => (index === at.columnIndex ? { ...item, blocks } : item)),
          };
        }
        const widths = normalizeWidths(merged.map(() => 100 / merged.length));
        return { ...row, columns: merged.map((item, index) => ({ ...item, width: widths[index] ?? item.width })) };
      });
    }
    default: {
      const exhaustive: never = target;
      return exhaustive;
    }
  }
}

export function placeBlock(rows: LayoutRow[], block: Block, target: DropTarget): LayoutRow[] {
  if (target.kind === "beside" && target.blockId === block.id) return rows;
  const at = locateBlock(rows, block.id);
  let nextTarget = target;
  if (at && target.kind === "stack") {
    const column = rows[at.rowIndex]?.columns[at.columnIndex];
    if (column?.id === target.columnId && at.blockIndex < target.index) {
      nextTarget = { ...target, index: target.index - 1 };
    }
  }
  const without = at ? removeBlockFromRows(rows, block.id).rows : rows;
  return insertBlock(without, block, nextTarget);
}

export function moveBlock(rows: LayoutRow[], id: string, target: DropTarget): LayoutRow[] {
  const found = findBlock(rows, id);
  if (!found) return rows;
  return placeBlock(rows, found, target);
}

export function duplicateBlock(rows: LayoutRow[], id: string): LayoutRow[] {
  const at = locateBlock(rows, id);
  const source = findBlock(rows, id);
  if (!at || !source) return rows;
  const column = rows[at.rowIndex]?.columns[at.columnIndex];
  if (!column) return rows;
  return insertBlock(rows, reidentifyBlock(source), { kind: "stack", columnId: column.id, index: at.blockIndex + 1 });
}

export function duplicateBlocks(rows: LayoutRow[], ids: string[]): LayoutRow[] {
  return ids.reduce((next, id) => duplicateBlock(next, id), rows);
}

export function removeBlocks(rows: LayoutRow[], ids: string[]): LayoutRow[] {
  return ids.reduce((next, id) => removeBlock(next, id), rows);
}

export function moveBlockBy(rows: LayoutRow[], id: string, delta: number): LayoutRow[] {
  const at = locateBlock(rows, id);
  if (!at) return rows;
  const column = rows[at.rowIndex]?.columns[at.columnIndex];
  if (!column) return rows;
  const nextIndex = at.blockIndex + delta;
  if (nextIndex < 0 || nextIndex >= column.blocks.length) return rows;
  const blocks = [...column.blocks];
  const [item] = blocks.splice(at.blockIndex, 1);
  if (!item) return rows;
  blocks.splice(nextIndex, 0, item);
  return updateColumn(rows, column.id, { blocks });
}

export function shiftBlockColumn(rows: LayoutRow[], id: string, delta: number): LayoutRow[] {
  const at = locateBlock(rows, id);
  if (!at) return rows;
  const row = rows[at.rowIndex];
  const source = row?.columns[at.columnIndex];
  const block = source?.blocks[at.blockIndex];
  if (!row || !source || !block) return rows;
  const destIndex = at.columnIndex + delta;
  if (destIndex < 0 || destIndex >= row.columns.length) {
    if (row.columns.length >= 4) return rows;
    const created = createColumn([block], 50);
    const columns = delta < 0 ? [created, ...row.columns] : [...row.columns, created];
    const stripped = columns.map((column) =>
      column.id === source.id ? { ...column, blocks: column.blocks.filter((item) => item.id !== id) } : column,
    );
    return rows.map((item, index) => (index === at.rowIndex ? pruneEmptyColumns(normalizeRow({ ...item, columns: stripped })) : item));
  }
  const dest = row.columns[destIndex];
  if (!dest) return rows;
  return rows.map((item, index) => {
    if (index !== at.rowIndex) return item;
    return {
      ...item,
      columns: item.columns.map((column) => {
        if (column.id === source.id) return { ...column, blocks: column.blocks.filter((entry) => entry.id !== id) };
        if (column.id === dest.id) return { ...column, blocks: [...column.blocks, block] };
        return column;
      }),
    };
  }).map((item) => pruneEmptyColumns(normalizeRow(item))).filter((item) => item.columns.some((column) => column.blocks.length > 0));
}

function pruneEmptyColumns(row: LayoutRow): LayoutRow {
  const kept = row.columns.filter((column) => column.blocks.length > 0);
  if (!kept.length || kept.length === row.columns.length) return row;
  return normalizeRow({ ...row, columns: kept });
}

function normalizeRow(row: LayoutRow): LayoutRow {
  const widths = normalizeWidths(row.columns.map((column) => column.width));
  return { ...row, columns: row.columns.map((column, index) => ({ ...column, width: widths[index] ?? column.width })) };
}

export function setRowPreset(rows: LayoutRow[], rowId: string, preset: WidthPreset): LayoutRow[] {
  return rows.map((row) => (row.id === rowId ? applyWidthPreset(row, preset) : row));
}

export function setColumnWidths(rows: LayoutRow[], rowId: string, widths: number[]): LayoutRow[] {
  return rows.map((row) => {
    if (row.id !== rowId) return row;
    const next = normalizeWidths(widths);
    return { ...row, columns: row.columns.map((column, index) => ({ ...column, width: next[index] ?? column.width })) };
  });
}

export function moveRow(rows: LayoutRow[], id: string, toIndex: number): LayoutRow[] {
  const from = rows.findIndex((row) => row.id === id);
  if (from < 0) return rows;
  const next = [...rows];
  const [item] = next.splice(from, 1);
  if (!item) return rows;
  next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, item);
  return next;
}

export function duplicateRow(rows: LayoutRow[], id: string): LayoutRow[] {
  const index = rows.findIndex((row) => row.id === id);
  const source = rows[index];
  if (!source) return rows;
  const next = [...rows];
  next.splice(index + 1, 0, reidentifyRow(source));
  return next;
}

export function removeRow(rows: LayoutRow[], id: string): LayoutRow[] {
  return rows.filter((row) => row.id !== id);
}

export function addColumn(rows: LayoutRow[], rowId: string): LayoutRow[] {
  return rows.map((row) => {
    if (row.id !== rowId || row.columns.length >= 4) return row;
    const columns = [...row.columns, createColumn([], 20)];
    const widths = normalizeWidths(columns.map(() => 100 / columns.length));
    return { ...row, columns: columns.map((column, index) => ({ ...column, width: widths[index] ?? column.width })) };
  });
}

export function siblingIndex(rows: LayoutRow[], id: string): number {
  return locateBlock(rows, id)?.blockIndex ?? -1;
}

export function activeTree(doc: SignatureDocument, variant: "newMessage" | "reply"): LayoutRow[] {
  return variant === "reply" ? doc.reply : doc.newMessage;
}

export function withTree(doc: SignatureDocument, variant: "newMessage" | "reply", tree: LayoutRow[]): SignatureDocument {
  return {
    ...doc,
    updatedAt: new Date().toISOString(),
    newMessage: variant === "newMessage" ? tree : doc.newMessage,
    reply: variant === "reply" ? tree : doc.reply,
  };
}

export function appendBlock(rows: LayoutRow[], block: Block): LayoutRow[] {
  if (!rows.length) return [rowFromBlocks([block])];
  const last = rows[rows.length - 1];
  const column = last?.columns[last.columns.length - 1];
  if (!last || !column) return [...rows, rowFromBlocks([block])];
  return insertBlock(rows, block, { kind: "stack", columnId: column.id, index: column.blocks.length });
}
