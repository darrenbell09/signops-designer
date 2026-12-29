import { mergeText } from "../model/tokens.ts";
import type {
  Block,
  BrandKit,
  Person,
  RenderAppearance,
  RenderOptions,
  SignatureDocument,
} from "../model/types.ts";
import { escapeHtml, safeUrl, sanitizeHtml } from "../sanitize/html.ts";

const DARK_SURFACE = "#1C2426";
const DARK_INK = "#F3F6F6";
const DARK_MUTED = "#C5D0D2";
const LIGHT_SURFACE = "#FFFFFF";
const LOGO_PLATE = "#F4F6F6";

function safeHex(value: string, fallback: string): string {
  return /^#[0-9A-Fa-f]{6}$/.test(value) ? value : fallback;
}

function safeFontStack(value: string): string {
  return /^[A-Za-z0-9 ,'-]+$/.test(value) ? value : "Arial, Helvetica, sans-serif";
}

function appearanceOf(options: RenderOptions): RenderAppearance {
  return options.appearance === "dark" ? "dark" : "light";
}

function colorOf(brand: BrandKit, key: Block["style"]["color"], appearance: RenderAppearance): string {
  switch (key) {
    case "primary":
      return safeHex(brand.primary, "#0F766E");
    case "accent":
      return safeHex(brand.accent, "#C45C26");
    case "muted":
      return appearance === "dark" ? DARK_MUTED : safeHex(brand.muted, "#4B5B60");
    case "ink":
      return appearance === "dark" ? DARK_INK : safeHex(brand.ink, "#11181C");
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

function fontOf(brand: BrandKit, key: Block["style"]["font"]): string {
  switch (key) {
    case "brand":
      return safeFontStack(brand.fontStack);
    case "arial":
      return "Arial, Helvetica, sans-serif";
    case "georgia":
      return "Georgia, Times, serif";
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

function cellStyle(block: Block, brand: BrandKit, appearance: RenderAppearance): string {
  const weight = block.style.bold ? "700" : "400";
  return [
    `color:${colorOf(brand, block.style.color, appearance)}`,
    `font-family:${fontOf(brand, block.style.font)}`,
    `font-size:${block.style.fontSize}px`,
    `font-weight:${weight}`,
    `text-align:${block.style.align}`,
    `padding-top:${block.style.paddingY}px`,
    `padding-bottom:${block.style.paddingY}px`,
    "line-height:1.4",
  ].join(";");
}

function personValue(person: Person, field: string, brand: BrandKit): string {
  if (field === "website_url") return person.website_url || brand.websiteUrl;
  if (field in person) {
    const value = person[field as keyof Person];
    return typeof value === "string" ? value : "";
  }
  return "";
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "";
  return `${first}${second}`.toUpperCase() || "?";
}

function link(href: string, label: string, style: string): string {
  const url = safeUrl(href);
  const text = escapeHtml(label);
  if (!url) return `<span style="${style}">${text}</span>`;
  return `<a href="${escapeHtml(url)}" style="${style};text-decoration:none" target="_blank" rel="noopener noreferrer">${text}</a>`;
}

function logoPlate(inner: string, appearance: RenderAppearance, brand: BrandKit): string {
  if (appearance !== "dark") return inner;
  const plate = brand.logoDarkOnTransparent ? LOGO_PLATE : DARK_SURFACE;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="background:${plate};padding:6px">${inner}</td></tr></table>`;
}

function renderBlock(block: Block, person: Person, brand: BrandKit, appearance: RenderAppearance): string {
  const style = cellStyle(block, brand, appearance);
  switch (block.type) {
    case "logo": {
      const src = safeUrl(brand.logoUrl);
      const wordmark = `<span style="${style};font-weight:700;letter-spacing:0.02em">${escapeHtml(brand.company)}</span>`;
      const image = src
        ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(brand.company)}" width="${block.width}" style="display:block;border:0;width:${block.width}px;height:auto" />`
        : wordmark;
      const inner = src ? logoPlate(image, appearance, brand) : wordmark;
      const href = safeUrl(mergeText(block.href, person, brand));
      const body = href
        ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
        : inner;
      return row(body, style);
    }
    case "photo": {
      const src = safeUrl(person.photo_url);
      if (src) {
        return row(
          `<img src="${escapeHtml(src)}" alt="${escapeHtml(person.display_name)}" width="${block.size}" height="${block.size}" style="display:block;border:0;width:${block.size}px;height:${block.size}px" />`,
          style,
        );
      }
      const fill = safeHex(brand.primary, "#0F766E");
      const mark = escapeHtml(initialsOf(person.display_name));
      return row(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td align="center" valign="middle" width="${block.size}" height="${block.size}" style="background:${fill};color:#FFFFFF;font-family:${safeFontStack(brand.fontStack)};font-size:${Math.max(12, Math.round(block.size / 2.8))}px;font-weight:700;width:${block.size}px;height:${block.size}px">${mark}</td></tr></table>`,
        style,
      );
    }
    case "text": {
      const text = mergeText(block.content, person, brand).trim();
      if (!text) return "";
      return row(escapeHtml(text), style);
    }
    case "contact": {
      const parts = block.fields
        .map((field) => {
          const value = personValue(person, field, brand).trim();
          if (!value) return "";
          if (field === "email") return link(`mailto:${value}`, value, style);
          if (field === "website_url") return link(value, value.replace(/^https:\/\//, ""), style);
          return `<span style="${style}">${escapeHtml(value)}</span>`;
        })
        .filter(Boolean);
      if (!parts.length) return "";
      const joiner = block.layout === "stack" ? "<br />" : escapeHtml(block.separator);
      return row(parts.join(joiner), style);
    }
    case "social": {
      const items = block.networks
        .map((network) => {
          const href =
            network === "linkedin"
              ? person.linkedin_url
              : network === "x"
                ? person.x_url
                : network === "github"
                  ? person.github_url
                  : person.website_url || brand.websiteUrl;
          const url = safeUrl(href);
          if (!url) return "";
          const label = network === "linkedin" ? "LinkedIn" : network === "x" ? "X" : network === "github" ? "GitHub" : "Web";
          return link(url, label, `${style};padding-right:10px`);
        })
        .filter(Boolean);
      if (!items.length) return "";
      return row(items.join(""), style);
    }
    case "banner": {
      const href = safeUrl(mergeText(block.href, person, brand));
      const label = escapeHtml(mergeText(block.label, person, brand) || "Learn more");
      const img = safeUrl(block.imageUrl || brand.bannerUrl);
      const inner = img
        ? `<img src="${escapeHtml(img)}" alt="${label}" width="320" style="display:block;border:0;width:320px;height:auto" />`
        : `<span style="display:inline-block;background:${safeHex(brand.primary, "#0F766E")};color:#FFFFFF;padding:8px 12px;font-family:${safeFontStack(brand.fontStack)};font-size:13px;font-weight:700">${label}</span>`;
      const body = href
        ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
        : inner;
      return row(body, style);
    }
    case "legal": {
      const text = mergeText(block.content || brand.disclaimer, person, brand).trim();
      if (!text) return "";
      return row(escapeHtml(text), style);
    }
    case "divider":
      return row(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse"><tr><td style="border-top:2px solid ${colorOf(brand, block.style.color, appearance)};font-size:0;line-height:0">\u00a0</td></tr></table>`,
        style,
      );
    case "spacer":
      return row(`<span style="font-size:0;line-height:${block.height}px">\u00a0</span>`, style);
    case "columns": {
      const left = renderTree(block.columns[0], person, brand, appearance);
      const right = renderTree(block.columns[1], person, brand, appearance);
      return row(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td valign="top" style="padding-right:14px">${left}</td><td valign="top">${right}</td></tr></table>`,
        style,
      );
    }
    default: {
      const exhaustive: never = block;
      return exhaustive;
    }
  }
}

function row(inner: string, style: string): string {
  return `<tr><td style="${style}">${inner}</td></tr>`;
}

function renderTree(blocks: Block[], person: Person, brand: BrandKit, appearance: RenderAppearance): string {
  const rows = blocks.map((block) => renderBlock(block, person, brand, appearance)).filter(Boolean).join("");
  const surface = appearance === "dark" ? DARK_SURFACE : LIGHT_SURFACE;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background:${surface}">${rows}</table>`;
}

export function renderBlocks(
  blocks: Block[],
  person: Person,
  brand: BrandKit,
  appearance: RenderAppearance = "light",
): string {
  return sanitizeHtml(renderTree(blocks, person, brand, appearance));
}

export function renderHtml(doc: SignatureDocument, options: RenderOptions): string {
  const tree = options.variant === "reply" ? doc.reply : doc.newMessage;
  return renderBlocks(tree, options.person, options.brand, appearanceOf(options));
}
