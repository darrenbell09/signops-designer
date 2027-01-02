import type { DropTarget } from "../model/types.ts";

export type DropGuide = "left" | "right" | "above" | "below" | "into" | "row";

export type RectLike = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

export type BlockHit = {
  blockId: string;
  columnId: string;
  rowId: string;
  rowIndex: number;
  columnIndex: number;
  blockIndex: number;
  columnCount: number;
  rect: RectLike;
};

export type ColumnHit = {
  columnId: string;
  rowId: string;
  rowIndex: number;
  columnIndex: number;
  blockCount: number;
  rect: RectLike;
};

export type RowHit = {
  rowId: string;
  rowIndex: number;
  rect: RectLike;
};

export type DropHit = {
  target: DropTarget;
  guide: DropGuide;
  rect: RectLike | null;
};

function contains(rect: RectLike, x: number, y: number, pad = 0): boolean {
  return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
}

function nearestBlock(blocks: BlockHit[], x: number, y: number): BlockHit | null {
  let best: BlockHit | null = null;
  let bestDist = Infinity;
  for (const block of blocks) {
    const cx = (block.rect.left + block.rect.right) / 2;
    const cy = (block.rect.top + block.rect.bottom) / 2;
    const dx = x < block.rect.left ? block.rect.left - x : x > block.rect.right ? x - block.rect.right : 0;
    const dy = y < block.rect.top ? block.rect.top - y : y > block.rect.bottom ? y - block.rect.bottom : 0;
    const dist = dx * dx + dy * dy + (dx === 0 && dy === 0 ? 0 : Math.hypot(x - cx, y - cy) * 0.01);
    if (dist < bestDist) {
      best = block;
      bestDist = dist;
    }
  }
  return best;
}

/** Map a pointer on the canvas to a row/column drop. Side hits create columns; gaps create rows. */
export function resolveDropHit(
  x: number,
  y: number,
  blocks: BlockHit[],
  columns: ColumnHit[],
  rows: RowHit[],
): DropHit {
  const overBlock = blocks.find((block) => contains(block.rect, x, y, 10));
  if (overBlock) {
    const relX = overBlock.rect.width ? (x - overBlock.rect.left) / overBlock.rect.width : 0.5;
    const relY = overBlock.rect.height ? (y - overBlock.rect.top) / overBlock.rect.height : 0.5;
    const canSplit = overBlock.columnCount < 4;
    if (canSplit && relX <= 0.34) {
      return { target: { kind: "beside", blockId: overBlock.blockId, side: "left" }, guide: "left", rect: overBlock.rect };
    }
    if (canSplit && relX >= 0.66) {
      return { target: { kind: "beside", blockId: overBlock.blockId, side: "right" }, guide: "right", rect: overBlock.rect };
    }
    if (relY <= 0.38) {
      return {
        target: { kind: "stack", columnId: overBlock.columnId, index: overBlock.blockIndex },
        guide: "above",
        rect: overBlock.rect,
      };
    }
    if (relY >= 0.62) {
      return {
        target: { kind: "stack", columnId: overBlock.columnId, index: overBlock.blockIndex + 1 },
        guide: "below",
        rect: overBlock.rect,
      };
    }
    return {
      target: { kind: "stack", columnId: overBlock.columnId, index: overBlock.blockIndex + 1 },
      guide: "into",
      rect: overBlock.rect,
    };
  }

  const overColumn = columns.find((column) => contains(column.rect, x, y, 16));
  if (overColumn) {
    return {
      target: { kind: "stack", columnId: overColumn.columnId, index: overColumn.blockCount },
      guide: "into",
      rect: overColumn.rect,
    };
  }

  if (!rows.length) {
    return { target: { kind: "row", index: 0 }, guide: "row", rect: null };
  }

  const ordered = [...rows].sort((a, b) => a.rect.top - b.rect.top);
  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  if (first && y < first.rect.top + 22) {
    return { target: { kind: "row", index: first.rowIndex }, guide: "row", rect: first.rect };
  }
  for (let i = 0; i < ordered.length - 1; i += 1) {
    const current = ordered[i];
    const next = ordered[i + 1];
    if (!current || !next) continue;
    if (y >= current.rect.bottom - 18 && y <= next.rect.top + 18) {
      return { target: { kind: "row", index: next.rowIndex }, guide: "row", rect: next.rect };
    }
  }
  if (last && y > last.rect.bottom - 22) {
    return { target: { kind: "row", index: last.rowIndex + 1 }, guide: "below", rect: last.rect };
  }

  const overRow = ordered.find((row) => contains(row.rect, x, y, 18));
  if (overRow) {
    const rowColumns = columns.filter((column) => column.rowId === overRow.rowId);
    const nearest = rowColumns.sort((a, b) => Math.abs((a.rect.left + a.rect.right) / 2 - x) - Math.abs((b.rect.left + b.rect.right) / 2 - x))[0];
    if (nearest) {
      if (rowColumns.length < 4 && x < nearest.rect.left + nearest.rect.width * 0.3) {
        const block = blocks.find((item) => item.columnId === nearest.columnId);
        if (block) return { target: { kind: "beside", blockId: block.blockId, side: "left" }, guide: "left", rect: nearest.rect };
      }
      return {
        target: { kind: "stack", columnId: nearest.columnId, index: nearest.blockCount },
        guide: "into",
        rect: nearest.rect,
      };
    }
  }

  const fallback = nearestBlock(blocks, x, y);
  if (fallback) {
    return {
      target: { kind: "stack", columnId: fallback.columnId, index: fallback.blockIndex + 1 },
      guide: "into",
      rect: fallback.rect,
    };
  }
  return { target: { kind: "row", index: rows.length }, guide: "row", rect: last?.rect ?? null };
}

export function collectDropHits(root: HTMLElement): { blocks: BlockHit[]; columns: ColumnHit[]; rows: RowHit[] } {
  const rows: RowHit[] = [];
  const columns: ColumnHit[] = [];
  const blocks: BlockHit[] = [];
  const rowNodes = Array.from(root.querySelectorAll<HTMLElement>(".sod-layout-row"));
  rowNodes.forEach((rowNode, rowIndex) => {
    const rowRect = rowNode.getBoundingClientRect();
    const rowId = rowNode.getAttribute("data-row") ?? `row-${rowIndex}`;
    rows.push({
      rowId,
      rowIndex,
      rect: rowRect,
    });
    const colNodes = Array.from(rowNode.querySelectorAll<HTMLElement>(":scope > .sod-layout-cols > .sod-layout-col"));
    colNodes.forEach((colNode, columnIndex) => {
      const columnId = colNode.getAttribute("data-column") ?? `col-${rowIndex}-${columnIndex}`;
      const blockNodes = Array.from(colNode.querySelectorAll<HTMLElement>(":scope > .sod-block"));
      columns.push({
        columnId,
        rowId,
        rowIndex,
        columnIndex,
        blockCount: blockNodes.length,
        rect: colNode.getBoundingClientRect(),
      });
      blockNodes.forEach((blockNode, blockIndex) => {
        const blockId = blockNode.getAttribute("data-block");
        if (!blockId) return;
        blocks.push({
          blockId,
          columnId,
          rowId,
          rowIndex,
          columnIndex,
          blockIndex,
          columnCount: colNodes.length,
          rect: blockNode.getBoundingClientRect(),
        });
      });
    });
  });
  return { blocks, columns, rows };
}
