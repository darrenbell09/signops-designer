import type {
  Align,
  BlockStyle,
  BoxSpacing,
  BrandColor,
  BrandFont,
  ImageSource,
  LabelStyle,
  LineStyle,
  VAlign,
  Visibility,
  WidthPreset,
} from "./types.ts";

export const DEFAULT_STYLE: BlockStyle = {
  color: "ink",
  font: "brand",
  fontSize: 13,
  fontWeight: 400,
  lineHeight: 1.4,
  letterSpacing: 0,
  align: "left",
  bold: false,
  paddingY: 2,
  link: "",
};

export const DEFAULT_SPACING: BoxSpacing = { padding: 0, margin: 0 };
export const DEFAULT_VISIBILITY: Visibility = { hideOnReply: false, hideOnMobile: false };

export function defaultStyle(overrides: Partial<BlockStyle> = {}): BlockStyle {
  const next = { ...DEFAULT_STYLE, ...overrides };
  if (overrides.bold === true && overrides.fontWeight === undefined) next.fontWeight = 700;
  if (overrides.fontWeight !== undefined) next.bold = overrides.fontWeight >= 600;
  return next;
}

export function defaultSpacing(overrides: Partial<BoxSpacing> = {}): BoxSpacing {
  return { ...DEFAULT_SPACING, ...overrides };
}

export function defaultVisibility(overrides: Partial<Visibility> = {}): Visibility {
  return { ...DEFAULT_VISIBILITY, ...overrides };
}

export function isBrandColor(value: unknown): value is BrandColor {
  return value === "primary" || value === "accent" || value === "ink" || value === "muted";
}

export function isHexColor(value: unknown): value is `#${string}` {
  return typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value);
}

export function isStyleColor(value: unknown): value is BrandColor | `#${string}` {
  return isBrandColor(value) || isHexColor(value);
}

export function isBrandFont(value: unknown): value is BrandFont {
  return value === "brand" || value === "arial" || value === "georgia";
}

export function isAlign(value: unknown): value is Align {
  return value === "left" || value === "center" || value === "right";
}

export function isVAlign(value: unknown): value is VAlign {
  return value === "top" || value === "middle" || value === "bottom";
}

export function isImageSource(value: unknown): value is ImageSource {
  return value === "brand" || value === "person" || value === "custom";
}

export function isLabelStyle(value: unknown): value is LabelStyle {
  return value === "none" || value === "short" || value === "full";
}

export function isLineStyle(value: unknown): value is LineStyle {
  return value === "solid" || value === "dashed" || value === "dotted";
}

export function isWidthPreset(value: unknown): value is WidthPreset {
  return value === "1" || value === "1:1" || value === "1:2" || value === "2:1" || value === "1:1:1" || value === "1:1:1:1";
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function safeHexOrEmpty(value: unknown): string {
  return typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value) ? value : "";
}
