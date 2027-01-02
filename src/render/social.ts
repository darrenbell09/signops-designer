import { contrastRatio, defaultDarkModeColors, ensureDarkContrast, resolveDarkModeColors } from "../model/darkMode.ts";
import { mergeText } from "../model/tokens.ts";
import { isHttpsUrl, networkInfo } from "../model/social.ts";
import type {
  BrandColor,
  BrandKit,
  DarkModeColors,
  Person,
  RenderAppearance,
  SocialBlock,
  SocialItem,
} from "../model/types.ts";
import { escapeHtml, safeUrl } from "../sanitize/html.ts";

function safeHex(value: string, fallback: string): string {
  return /^#[0-9A-Fa-f]{6}$/.test(value) ? value : fallback;
}

function luma(hex: string): number {
  const raw = hex.slice(1);
  const r = Number.parseInt(raw.slice(0, 2), 16);
  const g = Number.parseInt(raw.slice(2, 4), 16);
  const b = Number.parseInt(raw.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function lightFill(brand: BrandKit, key: BrandColor): string {
  switch (key) {
    case "primary":
      return safeHex(brand.primary, "#0B3D2E");
    case "accent":
      return safeHex(brand.accent, "#C45C26");
    case "muted":
      return safeHex(brand.muted, "#4B5B60");
    case "ink":
      return safeHex(brand.ink, "#121715");
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

function colorOf(brand: BrandKit, key: BrandColor, appearance: RenderAppearance, darkColors: DarkModeColors, badge: boolean): string {
  if (appearance === "dark" && badge) {
    // White glyphs need a fill that stays distinct from the dark surface and from white.
    const icon = safeHex(darkColors.icon, "");
    const fill = icon && luma(icon) <= 140 ? icon : lightFill(brand, key);
    const raised = contrastRatio(fill, "#1C2426") >= 3 ? fill : ensureDarkContrast(fill, "#1C2426", 3);
    return contrastRatio("#FFFFFF", raised) >= 4.5 ? raised : "#344054";
  }
  if (appearance === "dark") {
    switch (key) {
      case "primary":
        return darkColors.link;
      case "accent":
        return safeHex(brand.accent, "#C45C26");
      case "muted":
        return darkColors.muted;
      case "ink":
        return darkColors.icon;
      default: {
        const exhaustive: never = key;
        return exhaustive;
      }
    }
  }
  switch (key) {
    case "primary":
      return safeHex(brand.primary, "#0B3D2E");
    case "accent":
      return safeHex(brand.accent, "#C45C26");
    case "muted":
      return safeHex(brand.muted, "#4B5B60");
    case "ink":
      return safeHex(brand.ink, "#121715");
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

export function resolveSocialHref(item: SocialItem, person: Person, brand: BrandKit): string {
  if (item.link.kind === "url") return isHttpsUrl(item.link.url) ? item.link.url.trim() : "";
  const token = item.link.token;
  const merged = mergeText(`{{${token}}}`, person, brand).trim();
  return safeUrl(merged);
}

function monoFolder(color: BrandColor, appearance: RenderAppearance): string {
  if (appearance === "dark" && color === "ink") return "dark-ink";
  if (appearance === "dark" && color === "muted") return "dark-muted";
  return color;
}

export function brandSocialIconSrc(network: SocialItem["network"]): string {
  // Brand PNGs bake a white rounded tile into the image, so the same asset
  // stays readable on light and dark panes (no CSS / white-variant swap).
  return `./assets/social/brand/${network}.png`;
}

export function socialIconSrc(item: SocialItem, block: SocialBlock, appearance: RenderAppearance): string {
  const network = item.network;
  switch (block.iconStyle) {
    case "brand":
      return brandSocialIconSrc(network);
    case "mono":
      return `./assets/social/mono/${monoFolder(block.color, appearance)}/${network}.png`;
    case "badge-circle":
    case "badge-square":
      return `./assets/social/white/${network}.png`;
    default: {
      const exhaustive: never = block.iconStyle;
      return exhaustive;
    }
  }
}

export function renderSocialBlock(
  block: SocialBlock,
  person: Person,
  brand: BrandKit,
  appearance: RenderAppearance,
  darkMode: DarkModeColors = defaultDarkModeColors(),
): string {
  const badgeStyle = block.iconStyle === "badge-circle" || block.iconStyle === "badge-square";
  const fill = colorOf(brand, block.color, appearance, resolveDarkModeColors(darkMode, brand), badgeStyle);
  const items = block.networks
    .map((item) => {
      const href = resolveSocialHref(item, person, brand);
      const url = safeUrl(href);
      if (!url) return "";
      const label = networkInfo(item.network).label;
      const src = socialIconSrc(item, block, appearance);
      const badge = badgeStyle;
      const iconSize = badge ? Math.max(10, Math.round(block.size * 0.62)) : block.size;
      const image = `<img src="${escapeHtml(src)}" alt="${escapeHtml(label)}" width="${iconSize}" height="${iconSize}" style="display:block;border:0;width:${iconSize}px;height:${iconSize}px" />`;
      const radius = block.iconStyle === "badge-circle" ? "border-radius:50%;" : "";
      const body = badge
        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td align="center" valign="middle" width="${block.size}" height="${block.size}" style="background:${fill};${radius}width:${block.size}px;height:${block.size}px">${image}</td></tr></table>`
        : image;
      return `<td style="padding-right:${block.iconGap}px"><a href="${escapeHtml(url)}" aria-label="${label}" style="text-decoration:none" target="_blank" rel="noopener noreferrer">${body}</a></td>`;
    })
    .filter(Boolean);
  if (!items.length) return "";
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>${items.join("")}</tr></table>`;
}
