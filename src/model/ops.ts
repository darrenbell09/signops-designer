import { newId } from "./ids.ts";
import { defaultStyle } from "./style.ts";
import type { Block, BlockType, SignatureDocument } from "./types.ts";

export function createBlock(type: BlockType): Block {
  const id = newId();
  const style = defaultStyle();
  switch (type) {
    case "logo":
      return { id, type, style, width: 52, href: "{{website_url}}" };
    case "photo":
      return { id, type, style, size: 64 };
    case "text":
      return {
        id,
        type,
        style: defaultStyle({ bold: true, fontSize: 15 }),
        content: "{{display_name}}",
      };
    case "contact":
      return {
        id,
        type,
        style: defaultStyle({ color: "muted", fontSize: 12 }),
        fields: ["email", "phone", "mobile"],
        separator: " · ",
        layout: "inline",
      };
    case "social":
      return { id, type, style, networks: ["linkedin", "website"] };
    case "banner":
      return {
        id,
        type,
        style,
        label: "Book a briefing",
        href: "{{website_url}}",
        imageUrl: "",
      };
    case "legal":
      return {
        id,
        type,
        style: defaultStyle({ color: "muted", fontSize: 11 }),
        content: "{{brand_name}} · confidential",
      };
    case "divider":
      return { id, type, style };
    case "spacer":
      return { id, type, style, height: 12 };
    case "columns":
      return {
        id,
        type,
        style,
        columns: [
          [createBlock("logo")],
          [createBlock("text"), createBlock("contact")],
        ],
      };
    default: {
      const exhaustive: never = type;
      throw new Error(`Unhandled block type: ${String(exhaustive)}`);
    }
  }
}

function mapTree(blocks: Block[], fn: (block: Block) => Block | null): Block[] {
  const next: Block[] = [];
  for (const block of blocks) {
    const mapped = fn(block);
    if (!mapped) continue;
    if (mapped.type === "columns") {
      next.push({
        ...mapped,
        columns: [
          mapTree(mapped.columns[0], fn),
          mapTree(mapped.columns[1], fn),
        ],
      });
    } else {
      next.push(mapped);
    }
  }
  return next;
}

export function findBlock(blocks: Block[], id: string): Block | null {
  for (const block of blocks) {
    if (block.id === id) return block;
    if (block.type === "columns") {
      const found = findBlock(block.columns[0], id) ?? findBlock(block.columns[1], id);
      if (found) return found;
    }
  }
  return null;
}

export function updateBlock(blocks: Block[], id: string, patch: Partial<Block>): Block[] {
  return mapTree(blocks, (block) => {
    if (block.id !== id) return block;
    return { ...block, ...patch, id: block.id, type: block.type } as Block;
  });
}

export function removeBlock(blocks: Block[], id: string): Block[] {
  return mapTree(blocks, (block) => (block.id === id ? null : block));
}

export function insertBlock(blocks: Block[], block: Block, index = blocks.length): Block[] {
  const next = [...blocks];
  next.splice(Math.max(0, Math.min(index, next.length)), 0, block);
  return next;
}

export function moveBlock(blocks: Block[], id: string, toIndex: number): Block[] {
  const from = blocks.findIndex((block) => block.id === id);
  if (from >= 0) {
    const next = [...blocks];
    const [item] = next.splice(from, 1);
    if (!item) return blocks;
    const dest = from < toIndex ? toIndex - 1 : toIndex;
    next.splice(Math.max(0, Math.min(dest, next.length)), 0, item);
    return next;
  }
  return blocks.map((block) => {
    if (block.type !== "columns") return block;
    return {
      ...block,
      columns: [moveBlock(block.columns[0], id, toIndex), moveBlock(block.columns[1], id, toIndex)],
    };
  });
}

export function duplicateBlock(blocks: Block[], id: string): Block[] {
  const index = blocks.findIndex((block) => block.id === id);
  if (index >= 0) {
    const source = blocks[index];
    if (!source) return blocks;
    return insertBlock(blocks, reidentify(source), index + 1);
  }
  return blocks.map((block) => {
    if (block.type !== "columns") return block;
    return {
      ...block,
      columns: [duplicateBlock(block.columns[0], id), duplicateBlock(block.columns[1], id)],
    };
  });
}

export function siblingIndex(blocks: Block[], id: string): number {
  const direct = blocks.findIndex((block) => block.id === id);
  if (direct >= 0) return direct;
  for (const block of blocks) {
    if (block.type !== "columns") continue;
    const nested = siblingIndex(block.columns[0], id);
    if (nested >= 0) return nested;
    const right = siblingIndex(block.columns[1], id);
    if (right >= 0) return right;
  }
  return -1;
}

function reidentify(block: Block): Block {
  const id = newId();
  if (block.type === "columns") {
    return {
      ...block,
      id,
      columns: [block.columns[0].map(reidentify), block.columns[1].map(reidentify)],
    };
  }
  return { ...block, id };
}

export function activeTree(doc: SignatureDocument, variant: "newMessage" | "reply"): Block[] {
  return variant === "reply" ? doc.reply : doc.newMessage;
}

export function withTree(
  doc: SignatureDocument,
  variant: "newMessage" | "reply",
  tree: Block[],
): SignatureDocument {
  return {
    ...doc,
    updatedAt: new Date().toISOString(),
    newMessage: variant === "newMessage" ? tree : doc.newMessage,
    reply: variant === "reply" ? tree : doc.reply,
  };
}
