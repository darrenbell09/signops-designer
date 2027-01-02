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

function channel(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

export function contrastRatio(foreground: string, background: string): number {
  const [fr, fg, fb] = parseRgb(safeHex(foreground) || "#000000");
  const [br, bg, bb] = parseRgb(safeHex(background) || "#FFFFFF");
  const lighter = Math.max(
    0.2126 * channel(fr) + 0.7152 * channel(fg) + 0.0722 * channel(fb),
    0.2126 * channel(br) + 0.7152 * channel(bg) + 0.0722 * channel(bb),
  );
  const darker = Math.min(
    0.2126 * channel(fr) + 0.7152 * channel(fg) + 0.0722 * channel(fb),
    0.2126 * channel(br) + 0.7152 * channel(bg) + 0.0722 * channel(bb),
  );
  return (lighter + 0.05) / (darker + 0.05);
}

/** Raise a text or icon color until it meets WCAG AA on the dark signature surface. */
export function ensureDarkContrast(hexColor: string, background = "#1C2426", minimum = 4.5): string {
  let current = safeHex(hexColor) || DARK_TEXT;
  for (let step = 0; step < 8 && contrastRatio(current, background) < minimum; step += 1) {
    current = lightenForDark(current, Math.min(245, LIGHTEN_FLOOR + step * 12));
  }
  return contrastRatio(current, background) >= minimum ? current : DARK_TEXT;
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
