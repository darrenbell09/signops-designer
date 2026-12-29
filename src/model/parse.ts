import { newId } from "./ids.ts";
import { clampInt, defaultStyle, isAlign, isBrandColor, isBrandFont } from "./style.ts";
import {
  SCHEMA_VERSION,
  type Block,
  type BlockStyle,
  type SignatureDocument,
  type SocialNetwork,
} from "./types.ts";

export class DocumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentError";
  }
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new DocumentError(`${label} must be an object`);
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function parseStyle(value: unknown): BlockStyle {
  if (value === undefined) return defaultStyle();
  const raw = asRecord(value, "style");
  return {
    color: isBrandColor(raw.color) ? raw.color : "ink",
    font: isBrandFont(raw.font) ? raw.font : "brand",
    fontSize: clampInt(raw.fontSize, 10, 28, 13),
    align: isAlign(raw.align) ? raw.align : "left",
    bold: raw.bold === true,
    paddingY: clampInt(raw.paddingY, 0, 24, 2),
  };
}

function parseNetworks(value: unknown): SocialNetwork[] {
  if (!Array.isArray(value)) return ["linkedin", "website"];
  const allowed: SocialNetwork[] = ["linkedin", "x", "website", "github"];
  return value.filter((item): item is SocialNetwork =>
    typeof item === "string" && (allowed as string[]).includes(item),
  );
}

function parseFields(value: unknown): string[] {
  if (!Array.isArray(value)) return ["email", "phone"];
  return value.filter((item): item is string => typeof item === "string").slice(0, 10);
}

export function parseBlock(value: unknown): Block {
  const raw = asRecord(value, "block");
  const id = asString(raw.id) || newId();
  const style = parseStyle(raw.style);
  const type = raw.type;
  switch (type) {
    case "logo":
      return {
        id,
        type,
        style,
        width: clampInt(raw.width, 40, 240, 120),
        href: asString(raw.href),
      };
    case "photo":
      return { id, type, style, size: clampInt(raw.size, 32, 128, 64) };
    case "text":
      return { id, type, style, content: asString(raw.content) };
    case "contact":
      return {
        id,
        type,
        style,
        fields: parseFields(raw.fields),
        separator: asString(raw.separator, " · ") || " · ",
        layout: raw.layout === "stack" ? "stack" : "inline",
      };
    case "social":
      return { id, type, style, networks: parseNetworks(raw.networks) };
    case "banner":
      return {
        id,
        type,
        style,
        label: asString(raw.label, "Learn more"),
        href: asString(raw.href),
        imageUrl: asString(raw.imageUrl),
      };
    case "legal":
      return { id, type, style, content: asString(raw.content) };
    case "divider":
      return { id, type, style };
    case "spacer":
      return { id, type, style, height: clampInt(raw.height, 4, 48, 12) };
    case "columns": {
      const cols = Array.isArray(raw.columns) ? raw.columns : [];
      const left = Array.isArray(cols[0]) ? cols[0].map(parseBlock) : [];
      const right = Array.isArray(cols[1]) ? cols[1].map(parseBlock) : [];
      return { id, type, style, columns: [left, right] };
    }
    default:
      throw new DocumentError(`Unknown block type: ${String(type)}`);
  }
}

function parseTree(value: unknown, label: string): Block[] {
  if (!Array.isArray(value)) throw new DocumentError(`${label} must be an array`);
  return value.map(parseBlock);
}

export function parseDocument(value: unknown): SignatureDocument {
  let raw: unknown = value;
  if (typeof value === "string") {
    try {
      raw = JSON.parse(value) as unknown;
    } catch {
      throw new DocumentError("Document JSON is invalid");
    }
  }
  const doc = asRecord(raw, "document");
  if (doc.schemaVersion !== SCHEMA_VERSION) {
    throw new DocumentError(`Unsupported schemaVersion: ${String(doc.schemaVersion)}`);
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    id: asString(doc.id) || newId("sig"),
    name: asString(doc.name, "Untitled signature"),
    brandKitId: asString(doc.brandKitId, "northline"),
    newMessage: parseTree(doc.newMessage, "newMessage"),
    reply: parseTree(doc.reply, "reply"),
    updatedAt: asString(doc.updatedAt, new Date().toISOString()),
  };
}

export function serializeDocument(doc: SignatureDocument): string {
  return JSON.stringify(doc);
}

export function cloneDocument(doc: SignatureDocument): SignatureDocument {
  return parseDocument(JSON.parse(JSON.stringify(doc)) as unknown);
}
