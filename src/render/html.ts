import { mergeText } from "../model/tokens.ts";
import type {
  Block,
  BrandKit,
  LayoutColumn,
  LayoutRow,
  Person,
  RenderAppearance,
  RenderOptions,
  SignatureDocument,
  SocialNetwork,
} from "../model/types.ts";
import { escapeHtml, safeImageSrc, safeUrl, sanitizeHtml } from "../sanitize/html.ts";

const DARK_SURFACE = "#1C2426";
const DARK_INK = "#F3F6F6";
const DARK_MUTED = "#C5D0D2";
const LIGHT_SURFACE = "#FFFFFF";
const LOGO_PLATE = "#F4F6F6";
const TABLE_WIDTH = 320;

type Paint = {
  person: Person;
  brand: BrandKit;
  appearance: RenderAppearance;
  mobile: boolean;
  variantReply: boolean;
};

function safeHex(value: string, fallback: string): string {
  return /^#[0-9A-Fa-f]{6}$/.test(value) ? value : fallback;
}

function safeFontStack(value: string): string {
  return /^[A-Za-z0-9 ,'-]+$/.test(value) ? value : "Arial, Helvetica, sans-serif";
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

function hidden(visibility: { hideOnReply: boolean; hideOnMobile: boolean }, paint: Paint): boolean {
  if (paint.variantReply && visibility.hideOnReply) return true;
  if (paint.mobile && visibility.hideOnMobile) return true;
  return false;
}

function cellStyle(block: Block, paint: Paint): string {
  return [
    `color:${colorOf(paint.brand, block.style.color, paint.appearance)}`,
    `font-family:${fontOf(paint.brand, block.style.font)}`,
    `font-size:${block.style.fontSize}px`,
    `font-weight:${block.style.fontWeight}`,
    `text-align:${block.style.align}`,
    `line-height:${block.style.lineHeight}`,
    `letter-spacing:${block.style.letterSpacing}px`,
    `padding:${block.spacing.padding}px`,
    `margin:${block.spacing.margin}px`,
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

function imageSrc(source: "brand" | "person" | "custom", custom: string, paint: Paint, kind: "logo" | "photo"): string {
  if (source === "custom") return safeImageSrc(custom);
  if (kind === "logo" || source === "brand") return safeImageSrc(paint.brand.logoUrl);
  return safeImageSrc(paint.person.photo_url);
}

function wrapLink(href: string, inner: string, paint: Paint): string {
  const url = safeUrl(mergeText(href, paint.person, paint.brand));
  if (!url) return inner;
  return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
}

function socialTarget(network: SocialNetwork, person: Person, brand: BrandKit): { href: string; label: string; mark: string } {
  switch (network) {
    case "linkedin":
      return { href: person.linkedin_url, label: "LinkedIn", mark: "in" };
    case "x":
      return { href: person.x_url, label: "X", mark: "x" };
    case "github":
      return { href: person.github_url, label: "GitHub", mark: "gh" };
    case "website":
      return { href: person.website_url || brand.websiteUrl, label: "Web", mark: "w" };
    default: {
      const exhaustive: never = network;
      return exhaustive;
    }
  }
}

function fieldLabel(field: string, style: "none" | "short" | "full"): string {
  if (style === "none") return "";
  const short: Record<string, string> = { email: "E", phone: "P", mobile: "M", website_url: "W" };
  const full: Record<string, string> = { email: "Email", phone: "Phone", mobile: "Mobile", website_url: "Web" };
  const label = style === "short" ? short[field] : full[field];
  return label ? `${label} ` : "";
}

function renderBlock(block: Block, paint: Paint): string {
  if (hidden(block.visibility, paint)) return "";
  const style = cellStyle(block, paint);
  switch (block.type) {
    case "logo": {
      const src = imageSrc(block.source, block.src, paint, "logo");
      const alt = escapeHtml(block.alt || paint.brand.company);
      const radius = block.radius ? `border-radius:${block.radius}px;` : "";
      const image = src
        ? `<img src="${escapeHtml(src)}" alt="${alt}" width="${block.width}" style="display:block;border:0;width:${block.width}px;height:auto;${radius}" />`
        : `<span style="${style};font-weight:700">${escapeHtml(paint.brand.company)}</span>`;
      const plated =
        src && paint.appearance === "dark"
          ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="background:${paint.brand.logoDarkOnTransparent ? LOGO_PLATE : DARK_SURFACE};padding:6px">${image}</td></tr></table>`
          : image;
      return wrapLink(block.href || block.style.link, plated, paint);
    }
    case "photo": {
      const src = imageSrc(block.source, block.src, paint, "photo");
      const alt = escapeHtml(block.alt || paint.person.display_name);
      const radius = `border-radius:${block.radius}px;`;
      const body = src
        ? `<img src="${escapeHtml(src)}" alt="${alt}" width="${block.size}" height="${block.size}" style="display:block;border:0;width:${block.size}px;height:${block.size}px;${radius}" />`
        : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td align="center" valign="middle" width="${block.size}" height="${block.size}" style="background:${safeHex(paint.brand.primary, "#0F766E")};color:#FFFFFF;font-family:${safeFontStack(paint.brand.fontStack)};font-size:${Math.max(12, Math.round(block.size / 2.8))}px;font-weight:700;width:${block.size}px;height:${block.size}px;${radius}">${escapeHtml(initialsOf(paint.person.display_name))}</td></tr></table>`;
      return wrapLink(block.href || block.style.link, body, paint);
    }
    case "text": {
      const text = mergeText(block.content, paint.person, paint.brand).trim();
      if (!text) return "";
      const body = `<span style="${style}">${escapeHtml(text)}</span>`;
      return wrapLink(block.style.link, body, paint);
    }
    case "contact": {
      const parts = block.fields
        .map((field) => {
          const value = personValue(paint.person, field, paint.brand).trim();
          if (!value) return "";
          const prefix = `${block.icons ? "• " : ""}${fieldLabel(field, block.labelStyle)}`;
          const label = `${escapeHtml(prefix)}${escapeHtml(value)}`;
          if (field === "email") {
            const url = safeUrl(`mailto:${value}`);
            return url ? `<a href="${escapeHtml(url)}" style="${style};text-decoration:none">${label}</a>` : `<span style="${style}">${label}</span>`;
          }
          if (field === "website_url") {
            const url = safeUrl(value);
            const shown = `${escapeHtml(prefix)}${escapeHtml(value.replace(/^https:\/\//, ""))}`;
            return url ? `<a href="${escapeHtml(url)}" style="${style};text-decoration:none" target="_blank" rel="noopener noreferrer">${shown}</a>` : `<span style="${style}">${shown}</span>`;
          }
          return `<span style="${style}">${label}</span>`;
        })
        .filter(Boolean);
      if (!parts.length) return "";
      return parts.join(block.layout === "stack" ? "<br />" : escapeHtml(block.separator));
    }
    case "social": {
      const fill = colorOf(paint.brand, block.color, paint.appearance);
      const ink = block.iconStyle === "solid" ? "#FFFFFF" : fill;
      const bg = block.iconStyle === "solid" ? fill : "transparent";
      const border = block.iconStyle === "outline" ? `border:1px solid ${fill};` : "";
      const items = block.networks
        .map((network) => {
          const target = socialTarget(network, paint.person, paint.brand);
          const url = safeUrl(target.href);
          if (!url) return "";
          const mark = block.iconStyle === "text" ? escapeHtml(target.label) : target.mark;
          return `<td style="padding-right:${block.iconGap}px"><a href="${escapeHtml(url)}" aria-label="${target.label}" style="text-decoration:none;color:${ink}" target="_blank" rel="noopener noreferrer"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td align="center" valign="middle" width="${block.size}" height="${block.size}" style="background:${bg};color:${ink};${border}font-family:${safeFontStack(paint.brand.fontStack)};font-size:10px;font-weight:700;width:${block.size}px;height:${block.size}px">${mark}</td></tr></table></a></td>`;
        })
        .filter(Boolean);
      if (!items.length) return "";
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>${items.join("")}</tr></table>`;
    }
    case "banner": {
      const label = escapeHtml(mergeText(block.label, paint.person, paint.brand) || "Learn more");
      const img = safeImageSrc(block.imageUrl || (block.mode === "image" ? paint.brand.bannerUrl : ""));
      const inner =
        block.mode === "image" && img
          ? `<img src="${escapeHtml(img)}" alt="${label}" width="${TABLE_WIDTH}" style="display:block;border:0;width:${TABLE_WIDTH}px;height:auto" />`
          : `<span style="display:inline-block;background:${colorOf(paint.brand, block.background, paint.appearance)};color:#FFFFFF;padding:${block.padY}px ${block.padX}px;font-family:${fontOf(paint.brand, block.style.font)};font-size:${block.style.fontSize}px;font-weight:700">${label}</span>`;
      return wrapLink(block.href, inner, paint);
    }
    case "legal": {
      const text = mergeText(block.content || paint.brand.disclaimer, paint.person, paint.brand).trim();
      if (!text) return "";
      return `<span style="${style}">${escapeHtml(text)}</span>`;
    }
    case "divider": {
      const width = Math.round((TABLE_WIDTH * block.widthPercent) / 100);
      const color = colorOf(paint.brand, block.style.color, paint.appearance);
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${width}" style="border-collapse:collapse;width:${width}px"><tr><td style="border-top:${block.thickness}px ${block.lineStyle} ${color};font-size:1px;line-height:1px;height:${block.thickness}px;width:${width}px">\u00a0</td></tr></table>`;
    }
    case "spacer":
      return `<span style="font-size:0;line-height:${block.height}px">\u00a0</span>`;
    default: {
      const exhaustive: never = block;
      return exhaustive;
    }
  }
}

function boxCss(background: string, borderWidth: number, borderColor: string, padding: number, margin: number): string {
  const parts = [`padding:${padding}px`, `margin:${margin}px`];
  if (background) parts.push(`background:${background}`);
  if (borderWidth > 0 && borderColor) parts.push(`border:${borderWidth}px solid ${borderColor}`);
  return parts.join(";");
}

function renderColumn(column: LayoutColumn, paint: Paint, widthPx: number): string {
  const blocks = column.blocks.map((block) => renderBlock(block, paint)).filter(Boolean);
  const inner = blocks
    .map((html, index) => `<tr><td style="padding-top:${index === 0 ? 0 : 2}px">${html}</td></tr>`)
    .join("");
  const table = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${widthPx}" style="border-collapse:collapse;width:${widthPx}px">${inner}</table>`;
  return `<td width="${widthPx}" valign="${column.valign}" style="width:${widthPx}px;${boxCss(column.background, column.borderWidth, column.borderColor, column.spacing.padding, column.spacing.margin)}">${table}</td>`;
}

function renderRow(row: LayoutRow, paint: Paint): string {
  if (hidden(row.visibility, paint)) return "";
  const gapTotal = row.gap * Math.max(0, row.columns.length - 1);
  const usable = TABLE_WIDTH - gapTotal;
  const cells: string[] = [];
  const widths = row.columns.map((column) => Math.max(24, Math.round((usable * column.width) / 100)));
  const drift = usable - widths.reduce((sum, width) => sum + width, 0);
  if (widths.length) widths[widths.length - 1] = Math.max(24, (widths[widths.length - 1] ?? 24) + drift);
  row.columns.forEach((column, index) => {
    const widthPx = widths[index] ?? 24;
    cells.push(renderColumn(column, paint, widthPx));
    if (index < row.columns.length - 1 && row.gap > 0) {
      cells.push(`<td width="${row.gap}" style="width:${row.gap}px;font-size:0;line-height:0">\u00a0</td>`);
    }
  });
  return `<tr><td valign="${row.valign}" style="${boxCss(row.background, row.borderWidth, row.borderColor, row.spacing.padding, row.spacing.margin)}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${TABLE_WIDTH}" style="border-collapse:collapse;width:${TABLE_WIDTH}px"><tr>${cells.join("")}</tr></table></td></tr>`;
}

export function renderRows(rows: LayoutRow[], options: RenderOptions): string {
  const paint: Paint = {
    person: options.person,
    brand: options.brand,
    appearance: options.appearance === "dark" ? "dark" : "light",
    mobile: options.mobile === true,
    variantReply: options.variant === "reply",
  };
  const surface = paint.appearance === "dark" ? DARK_SURFACE : LIGHT_SURFACE;
  const body = rows.map((row) => renderRow(row, paint)).join("");
  return sanitizeHtml(
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${TABLE_WIDTH}" style="border-collapse:collapse;width:${TABLE_WIDTH}px;background:${surface}">${body}</table>`,
  );
}

export function renderHtml(doc: SignatureDocument, options: RenderOptions): string {
  const rows = options.variant === "reply" ? doc.reply : doc.newMessage;
  return renderRows(rows, options);
}

export function renderBlocks(rows: LayoutRow[], person: Person, brand: BrandKit, appearance: RenderAppearance = "light"): string {
  return renderRows(rows, { person, brand, variant: "newMessage", appearance });
}
