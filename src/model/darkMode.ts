import type { BrandKit, DarkModeColors } from "./types.ts";

export const DARK_TEXT = "#E8EEF2";
export const DARK_MUTED = "#C5D0D2";
export const DARK_ICON = "#E8EEF2";
const LIGHTEN_FLOOR = 170;

const HEX = /^#[0-9A-Fa-f]{6}$/;

export function defaultDarkModeColors(): DarkModeColors {
  return { text: "", muted: "", link: "", icon: "" };
}

export function safeHex(value: unknown): string {
  if (typeof value !== "string") return "";
  const raw = value.trim();
  return HEX.test(raw) ? raw : "";
}

function parseRgb(hex: string): [number, number, number] {
  const raw = hex.slice(1);
  return [Number.parseInt(raw.slice(0, 2), 16), Number.parseInt(raw.slice(2, 4), 16), Number.parseInt(raw.slice(4, 6), 16)];
}

function luma(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function toHex(r: number, g: number, b: number): string {
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`.toUpperCase();
}

export function lightenForDark(hexColor: string, floor = LIGHTEN_FLOOR): string {
  const valid = safeHex(hexColor) || "#0B3D2E";
  const [r, g, b] = parseRgb(valid);
  const value = luma(r, g, b);
  if (value >= floor) return toHex(r, g, b);
  const t = Math.min(1, Math.max(0.35, (floor - value) / Math.max(floor, 1)));
  return toHex(Math.round(r + (255 - r) * t), Math.round(g + (255 - g) * t), Math.round(b + (255 - b) * t));
}

export function resolveDarkModeColors(darkMode: DarkModeColors | undefined, brand: Pick<BrandKit, "primary">): DarkModeColors {
  const raw = darkMode ?? defaultDarkModeColors();
  const primary = safeHex(brand.primary) || "#0B3D2E";
  return {
    text: safeHex(raw.text) || DARK_TEXT,
    muted: safeHex(raw.muted) || DARK_MUTED,
    link: safeHex(raw.link) || lightenForDark(primary),
    icon: safeHex(raw.icon) || DARK_ICON,
  };
}
