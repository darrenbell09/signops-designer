import type { Align, BlockStyle, BrandColor, BrandFont } from "./types.ts";

export const DEFAULT_STYLE: BlockStyle = {
  color: "ink",
  font: "brand",
  fontSize: 13,
  align: "left",
  bold: false,
  paddingY: 2,
};

export function defaultStyle(overrides: Partial<BlockStyle> = {}): BlockStyle {
  return { ...DEFAULT_STYLE, ...overrides };
}

export function isBrandColor(value: unknown): value is BrandColor {
  return value === "primary" || value === "accent" || value === "ink" || value === "muted";
}

export function isBrandFont(value: unknown): value is BrandFont {
  return value === "brand" || value === "arial" || value === "georgia";
}

export function isAlign(value: unknown): value is Align {
  return value === "left" || value === "center" || value === "right";
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}
