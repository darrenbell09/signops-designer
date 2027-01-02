import { defaultDarkModeColors, safeHex } from "./darkMode.ts";
import { newId } from "./ids.ts";
import { createColumn, createRow, normalizeWidths } from "./layout.ts";
import { migrateLegacyTree } from "./migrate.ts";
import {
  clampInt,
  clampNumber,
  defaultSpacing,
  defaultStyle,
  defaultVisibility,
  isAlign,
  isBrandColor,
  isBrandFont,
  isStyleColor,
  isImageSource,
  isLabelStyle,
  isLineStyle,
  isVAlign,
  safeHexOrEmpty,
} from "./style.ts";
import { parseSocialIconStyle, parseSocialItems } from "./social.ts";
import {
  DEFAULT_SIGNATURE_WIDTH,
  LEGACY_SCHEMA_VERSION,
  MAX_SIGNATURE_WIDTH,
  MIN_SIGNATURE_WIDTH,
  SCHEMA_VERSION,
  type Block,
  type BlockStyle,
  type BoxSpacing,
  type DarkModeColors,
  type LayoutColumn,
  type LayoutRow,
  type SignatureDocument,
  type Visibility,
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
  const bold = raw.bold === true;
  const fontWeight = clampInt(raw.fontWeight, 400, 700, bold ? 700 : 400);
  return {
    color: isStyleColor(raw.color) ? raw.color : "ink",
    font: isBrandFont(raw.font) ? raw.font : "brand",
    fontSize: clampInt(raw.fontSize, 10, 28, 13),
    fontWeight,
    lineHeight: clampNumber(raw.lineHeight, 1, 2, 1.4),
    letterSpacing: clampNumber(raw.letterSpacing, -1, 4, 0),
    align: isAlign(raw.align) ? raw.align : "left",
    bold: fontWeight >= 600,
    paddingY: clampInt(raw.paddingY, 0, 24, 2),
    link: asString(raw.link),
  };
}

function parseSpacing(value: unknown, fallbackPadding = 0): BoxSpacing {
  if (value === undefined) return defaultSpacing({ padding: fallbackPadding });
  const raw = asRecord(value, "spacing");
  return {
    padding: clampInt(raw.padding, 0, 32, fallbackPadding),
    margin: clampInt(raw.margin, 0, 32, 0),
  };
}

function parseVisibility(value: unknown): Visibility {
  if (value === undefined) return defaultVisibility();
  const raw = asRecord(value, "visibility");
  return {
    hideOnReply: raw.hideOnReply === true,
    hideOnMobile: raw.hideOnMobile === true,
  };
}

function parseFields(value: unknown): string[] {
  if (!Array.isArray(value)) return ["email", "phone"];
  return value.filter((item): item is string => typeof item === "string").slice(0, 10);
}

function blockBase(raw: Record<string, unknown>) {
  const style = parseStyle(raw.style);
  return {
    id: asString(raw.id) || newId(),
    style,
    spacing: parseSpacing(raw.spacing, style.paddingY),
    visibility: parseVisibility(raw.visibility),
  };
}

export function parseBlock(value: unknown): Block {
  const raw = asRecord(value, "block");
  const base = blockBase(raw);
  const type = raw.type;
  switch (type) {
    case "logo":
      return {
        ...base,
        type,
        width: clampInt(raw.width, 40, 240, 120),
        href: asString(raw.href),
        source: isImageSource(raw.source) ? raw.source : "brand",
        src: asString(raw.src),
        radius: clampInt(raw.radius, 0, 999, 0),
        alt: asString(raw.alt),
      };
    case "photo":
      return {
        ...base,
        type,
        size: clampInt(raw.size, 32, 128, 64),
        source: isImageSource(raw.source) ? raw.source : "person",
        src: asString(raw.src),
        radius: clampInt(raw.radius, 0, 999, 0),
        alt: asString(raw.alt),
        href: asString(raw.href),
      };
    case "text":
      return { ...base, type, content: asString(raw.content) };
    case "contact":
      return {
        ...base,
        type,
        fields: parseFields(raw.fields),
        separator: asString(raw.separator, " · ") || " · ",
        layout: raw.layout === "stack" ? "stack" : "inline",
        icons: raw.icons === true,
        labelStyle: isLabelStyle(raw.labelStyle) ? raw.labelStyle : "none",
      };
    case "social":
      return {
        ...base,
        type,
        networks: parseSocialItems(raw.networks),
        iconStyle: parseSocialIconStyle(raw.iconStyle),
        size: clampInt(raw.size, 16, 36, 26),
        color: isBrandColor(raw.color) ? raw.color : "primary",
        iconGap: clampInt(raw.iconGap, 0, 16, 6),
      };
    case "banner":
      return {
        ...base,
        type,
        mode: raw.mode === "image" ? "image" : "button",
        label: asString(raw.label, "Learn more"),
        href: asString(raw.href),
        imageUrl: asString(raw.imageUrl),
        background: isStyleColor(raw.background) ? raw.background : "primary",
        color: isStyleColor(raw.color) ? raw.color : "ink",
        padX: clampInt(raw.padX, 4, 24, 12),
        padY: clampInt(raw.padY, 2, 20, 8),
      };
    case "legal":
      return { ...base, type, content: asString(raw.content) };
    case "divider":
      return {
        ...base,
        type,
        lineStyle: isLineStyle(raw.lineStyle) ? raw.lineStyle : "solid",
        thickness: clampInt(raw.thickness, 1, 6, 2),
        widthPercent: clampInt(raw.widthPercent, 20, 100, 100),
      };
    case "spacer":
      return { ...base, type, height: clampInt(raw.height, 4, 48, 12) };
    default:
      throw new DocumentError(`Unknown block type: ${String(type)}`);
  }
}

type LegacyNode = Block | { id: string; type: "columns"; columns: [LegacyNode[], LegacyNode[]] };

function parseLegacyBlock(value: unknown): LegacyNode {
  const raw = asRecord(value, "block");
  if (raw.type === "columns") {
    const cols = Array.isArray(raw.columns) ? raw.columns : [];
    const left = Array.isArray(cols[0]) ? cols[0].map(parseLegacyBlock) : [];
    const right = Array.isArray(cols[1]) ? cols[1].map(parseLegacyBlock) : [];
    return { id: asString(raw.id) || newId(), type: "columns", columns: [left, right] };
  }
  return parseBlock(value);
}

function parseColumn(value: unknown): LayoutColumn {
  const raw = asRecord(value, "column");
  const blocks = Array.isArray(raw.blocks) ? raw.blocks.map(parseBlock) : [];
  const column = createColumn(blocks, clampInt(raw.width, 2, 100, 100));
  return {
    ...column,
    id: asString(raw.id) || column.id,
    spacing: parseSpacing(raw.spacing),
    background: safeHexOrEmpty(raw.background),
    borderWidth: clampInt(raw.borderWidth, 0, 4, 0),
    borderColor: safeHexOrEmpty(raw.borderColor),
    valign: isVAlign(raw.valign) ? raw.valign : "top",
  };
}

function parseRow(value: unknown): LayoutRow {
  const raw = asRecord(value, "row");
  const parsed = Array.isArray(raw.columns) ? raw.columns.map(parseColumn) : [];
  const columns = parsed.slice(0, 4);
  if (parsed.length > 4 && columns[3]) {
    columns[3] = { ...columns[3], blocks: [...columns[3].blocks, ...parsed.slice(4).flatMap((column) => column.blocks)] };
  }
  if (!columns.length) columns.push(createColumn());
  const widths = normalizeWidths(columns.map((column) => column.width));
  const row = createRow(columns.map((column, index) => ({ ...column, width: widths[index] ?? 100 })));
  return {
    ...row,
    id: asString(raw.id) || row.id,
    valign: isVAlign(raw.valign) ? raw.valign : "top",
    gap: clampInt(raw.gap, 0, 32, 12),
    spacing: parseSpacing(raw.spacing),
    background: safeHexOrEmpty(raw.background),
    borderWidth: clampInt(raw.borderWidth, 0, 4, 0),
    borderColor: safeHexOrEmpty(raw.borderColor),
    visibility: parseVisibility(raw.visibility),
  };
}

function parseRows(value: unknown, label: string, legacy: boolean): LayoutRow[] {
  if (!Array.isArray(value)) throw new DocumentError(`${label} must be an array`);
  if (legacy) return migrateLegacyTree(value.map(parseLegacyBlock));
  return value.map(parseRow);
}

function parseDarkMode(value: unknown): DarkModeColors {
  if (value === undefined || value === null) return defaultDarkModeColors();
  if (typeof value !== "object" || Array.isArray(value)) return defaultDarkModeColors();
  const raw = value as Record<string, unknown>;
  return {
    text: safeHex(raw.text),
    muted: safeHex(raw.muted),
    link: safeHex(raw.link),
    icon: safeHex(raw.icon),
  };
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
  const version = doc.schemaVersion;
  if (version !== SCHEMA_VERSION && version !== LEGACY_SCHEMA_VERSION) {
    throw new DocumentError(`Unsupported schemaVersion: ${String(version)}`);
  }
  const legacy = version === LEGACY_SCHEMA_VERSION;
  return {
    schemaVersion: SCHEMA_VERSION,
    id: asString(doc.id) || newId("sig"),
    name: asString(doc.name, "Untitled signature"),
    brandKitId: asString(doc.brandKitId, "brightharbor"),
    width: clampInt(doc.width, MIN_SIGNATURE_WIDTH, MAX_SIGNATURE_WIDTH, DEFAULT_SIGNATURE_WIDTH),
    darkMode: parseDarkMode(doc.darkMode),
    newMessage: parseRows(doc.newMessage, "newMessage", legacy),
    reply: parseRows(doc.reply, "reply", legacy),
    updatedAt: asString(doc.updatedAt, new Date().toISOString()),
  };
}

export function serializeDocument(doc: SignatureDocument): string {
  return JSON.stringify(doc);
}

export function cloneDocument(doc: SignatureDocument): SignatureDocument {
  return parseDocument(JSON.parse(JSON.stringify(doc)) as unknown);
}
