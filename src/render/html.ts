import { DEFAULT_SIGNATURE_WIDTH, MAX_SIGNATURE_WIDTH, MIN_SIGNATURE_WIDTH } from "../model/types.ts";
import { defaultDarkModeColors, ensureDarkContrast, resolveDarkModeColors } from "../model/darkMode.ts";
import { isBrandColor, isHexColor } from "../model/style.ts";
import { mergeText } from "../model/tokens.ts";
import type {
  Block,
  BrandColor,
  BrandKit,
  DarkModeColors,
  LayoutColumn,
  LayoutRow,
  Person,
  RenderAppearance,
  RenderOptions,
  SignatureDocument,
  StyleColor,
} from "../model/types.ts";
import { escapeHtml, safeImageSrc, safeUrl, sanitizeHtml } from "../sanitize/html.ts";
import { renderSocialBlock } from "./social.ts";

const DARK_SURFACE = "#1C2426";
const LIGHT_SURFACE = "#FFFFFF";
const LOGO_PLATE = "#F4F6F6";
type Paint = {
  width: number;
  contentWidth: number;
  person: Person;
  brand: BrandKit;
  appearance: RenderAppearance;
  mobile: boolean;
  variantReply: boolean;
  darkColors: DarkModeColors;
  galleryPlaceholders: boolean;
};

function mediaPlaceholder(label: string, width: number, height: number): string {
  return `<span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:${width}px;height:${height}px;border:1px dashed #9AA6A1;border-radius:4px;background:#F4F6F6;color:#5F6965;font:500 11px Arial, Helvetica, sans-serif">${escapeHtml(label)}</span>`;
}

function safeHex(value: string, fallback: string): string {
  return /^#[0-9A-Fa-f]{6}$/.test(value) ? value : fallback;
}

function safeFontStack(value: string): string {
  return /^[A-Za-z0-9 ,'-]+$/.test(value) ? value : "Arial, Helvetica, sans-serif";
}

function colorOf(paint: Paint, key: StyleColor): string {
  if (isHexColor(key)) return paint.appearance === "dark" ? ensureDarkContrast(key) : key;
  const token: BrandColor = isBrandColor(key) ? key : "ink";
  if (paint.appearance === "dark") {
    switch (token) {
      case "primary":
        return ensureDarkContrast(paint.darkColors.link);
      case "accent":
        return ensureDarkContrast(safeHex(paint.brand.accent, "#C45C26"));
      case "muted":
        return ensureDarkContrast(paint.darkColors.muted);
      case "ink":
        return ensureDarkContrast(paint.darkColors.text);
      default: {
        const exhaustive: never = token;
        return exhaustive;
      }
    }
  }
  switch (token) {
    case "primary":
      return safeHex(paint.brand.primary, "#0B3D2E");
    case "accent":
      return safeHex(paint.brand.accent, "#C45C26");
    case "muted":
      return safeHex(paint.brand.muted, "#4B5B60");
    case "ink":
      return safeHex(paint.brand.ink, "#121715");
    default: {
      const exhaustive: never = token;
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
    `color:${colorOf(paint, block.style.color)}`,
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

function fieldLabel(field: string, style: "none" | "short" | "full"): string {
  if (style === "none") return "";
  const short: Record<string, string> = { email: "E", phone: "P", mobile: "M", website_url: "W" };
  const full: Record<string, string> = { email: "Email", phone: "Phone", mobile: "Mobile", website_url: "Web" };
  const label = style === "short" ? short[field] : full[field];
  return label ? `${label} ` : "";
}

function imageMargin(align: Block["style"]["align"]): string {
  if (align === "center") return "margin:0 auto;";
  if (align === "right") return "margin:0 0 0 auto;";
  return "";
}

function renderBlock(block: Block, paint: Paint): string {
  if (hidden(block.visibility, paint)) return "";
  const style = cellStyle(block, paint);
  switch (block.type) {
    case "logo": {
      const src = imageSrc(block.source, block.src, paint, "logo");
      if (!src) {
        return paint.galleryPlaceholders
          ? mediaPlaceholder("Logo", block.width, Math.max(24, Math.round(block.width * 0.45)))
          : "";
      }
      const alt = escapeHtml(block.alt || paint.brand.company);
      const radius = block.radius ? `border-radius:${block.radius}px;` : "";
      const image = `<img src="${escapeHtml(src)}" alt="${alt}" width="${block.width}" style="display:block;border:0;width:${block.width}px;height:auto;${radius}${imageMargin(block.style.align)}" />`;
      // Dark mode: plate only the logo image when the brand mark is dark-on-transparent.
      // Never stretch a light plate across the whole logo row — the row stays dark.
      const plated =
        paint.appearance === "dark" && paint.brand.logoDarkOnTransparent
          ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;display:inline-table"><tr><td style="background:${LOGO_PLATE};padding:4px;line-height:0;width:${block.width}px">${image}</td></tr></table>`
          : image;
      return alignWrap(wrapLink(block.href || block.style.link, plated, paint), block.style.align);
    }
    case "photo": {
      const src = imageSrc(block.source, block.src, paint, "photo");
      if (!src) {
        return paint.galleryPlaceholders ? mediaPlaceholder("Photo", block.size, block.size) : "";
      }
      const alt = escapeHtml(block.alt || paint.person.display_name);
      const radius = `border-radius:${block.radius}px;`;
      const body = `<img src="${escapeHtml(src)}" alt="${alt}" width="${block.size}" height="${block.size}" style="display:block;border:0;width:${block.size}px;height:${block.size}px;${radius}${imageMargin(block.style.align)}" />`;
      return alignWrap(wrapLink(block.href || block.style.link, body, paint), block.style.align);
    }
    case "text": {
      const text = mergeText(block.content, paint.person, paint.brand).trim();
      if (!text) return "";
      const body = `<span style="${style}">${escapeHtml(text)}</span>`;
      return wrapLink(block.style.link, body, paint);
    }
    case "contact": {
      const items = block.fields
        .map((field) => {
          const value = personValue(paint.person, field, paint.brand).trim();
          if (!value) return null;
          const prefix = block.icons ? "" : fieldLabel(field, block.labelStyle);
          const shown = field === "website_url" ? value.replace(/^https:\/\//, "") : value;
          const label = `${escapeHtml(prefix)}${escapeHtml(shown)}`;
          let body: string;
          if (field === "email") {
            const url = safeUrl(`mailto:${value}`);
            body = url
              ? `<a href="${escapeHtml(url)}" style="${style};text-decoration:none">${label}</a>`
              : `<span style="${style}">${label}</span>`;
          } else if (field === "website_url") {
            const url = safeUrl(value);
            body = url
              ? `<a href="${escapeHtml(url)}" style="${style};text-decoration:none" target="_blank" rel="noopener noreferrer">${label}</a>`
              : `<span style="${style}">${label}</span>`;
          } else {
            body = `<span style="${style}">${label}</span>`;
          }
          return { field, body };
        })
        .filter((item): item is { field: string; body: string } => item !== null);
      if (!items.length) return "";
      if (!block.icons) {
        const separator = block.separator.replaceAll(" ", "\u00a0") || "\u00a0·\u00a0";
        return items.map((item) => item.body).join(block.layout === "stack" ? "<br />" : escapeHtml(separator));
      }
      return alignWrap(renderContactIcons(items, block.layout, paint.appearance), block.style.align);
    }
    case "social": {
      const icons = renderSocialBlock(block, paint.person, paint.brand, paint.appearance, paint.darkColors);
      if (!icons) return icons;
      const align = block.style.align;
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;width:100%"><tr><td align="${align}" valign="middle" style="text-align:${align}">${icons}</td></tr></table>`;
    }
    case "banner": {
      const label = escapeHtml(mergeText(block.label, paint.person, paint.brand) || "Learn more");
      const img = safeImageSrc(block.imageUrl || (block.mode === "image" ? paint.brand.bannerUrl : ""));
      const inner =
        block.mode === "image" && img
          ? `<img src="${escapeHtml(img)}" alt="${label}" width="${paint.contentWidth}" style="display:block;border:0;width:${paint.contentWidth}px;height:auto;object-fit:cover;object-position:center 32%" />`
          : `<span style="display:inline-block;background:${colorOf({ ...paint, appearance: "light" }, block.background)};color:${colorOf({ ...paint, appearance: "light" }, block.color)};padding:${block.padY}px ${block.padX}px;font-family:${fontOf(paint.brand, block.style.font)};font-size:${block.style.fontSize}px;font-weight:700">${label}</span>`;
      return alignWrap(wrapLink(block.href, inner, paint), block.style.align);
    }
    case "legal": {
      const text = mergeText(block.content || paint.brand.disclaimer, paint.person, paint.brand).trim();
      if (!text) return "";
      return `<span style="${style}">${escapeHtml(text)}</span>`;
    }
    case "divider": {
      const width = Math.max(8, Math.round((paint.contentWidth * block.widthPercent) / 100));
      const color = colorOf(paint, block.style.color);
      return alignWrap(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${width}" style="border-collapse:collapse;width:${width}px"><tr><td style="border-top:${block.thickness}px ${block.lineStyle} ${color};font-size:1px;line-height:1px;height:${block.thickness}px;width:${width}px">\u00a0</td></tr></table>`,
        block.style.align,
      );
    }
    case "spacer":
      return `<span style="font-size:0;line-height:${block.height}px">\u00a0</span>`;
    default: {
      const exhaustive: never = block;
      return exhaustive;
    }
  }
}

function contactGlyph(field: string): string {
  if (field === "website_url") return "website";
  if (field === "mobile") return "mobile";
  if (field === "phone") return "phone";
  return "email";
}

function renderContactIcons(
  items: { field: string; body: string }[],
  layout: "inline" | "stack",
  appearance: RenderAppearance,
): string {
  const folder = appearance === "dark" ? "./assets/contact/dark" : "./assets/contact";
  const iconCell = (field: string) => {
    const src = `${folder}/${contactGlyph(field)}.png`;
    return `<td width="22" valign="middle" style="width:22px;padding:2px 8px 2px 0;line-height:0"><img src="${src}" alt="" width="16" height="16" style="display:block;border:0;width:16px;height:16px" /></td>`;
  };
  if (layout === "inline") {
    const cells = items
      .map((item, index) => {
        const gap = index === 0 ? "" : `<td width="12" style="width:12px;font-size:0;line-height:0">&nbsp;</td>`;
        return `${gap}${iconCell(item.field)}<td valign="middle" style="padding:2px 0">${item.body}</td>`;
      })
      .join("");
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>${cells}</tr></table>`;
  }
  const rows = items
    .map((item) => `<tr>${iconCell(item.field)}<td valign="middle" style="padding:2px 0">${item.body}</td></tr>`)
    .join("");
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">${rows}</table>`;
}

function paintBackground(background: string, paint: Paint): string {
  if (!background || paint.appearance !== "dark") return background;
  const hex = background.trim().toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(hex)) return background;
  const n = Number.parseInt(hex.slice(1), 16);
  const r = n >> 16;
  const g = (n >> 8) & 255;
  const b = n & 255;
  // Light row and column fills become the dark surface. The logo plate is painted separately.
  if ((r * 299 + g * 587 + b * 114) / 1000 >= 200) return DARK_SURFACE;
  return background;
}

function boxCss(background: string, borderWidth: number, borderColor: string, padding: number, margin: number, paint: Paint): string {
  const parts = [`padding:${padding}px`, `margin:${margin}px`];
  const fill = paintBackground(background, paint);
  if (fill) parts.push(`background:${fill}`);
  if (borderWidth > 0 && borderColor) parts.push(`border:${borderWidth}px solid ${borderColor}`);
  return parts.join(";");
}

function alignWrap(html: string, align: Block["style"]["align"]): string {
  if (!html || align === "left") return html;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;width:100%"><tr><td align="${align}" style="text-align:${align}">${html}</td></tr></table>`;
}

function isRuleColumn(column: LayoutColumn): boolean {
  return column.width <= 4 && isHexColor(column.background);
}

function columnHasContent(column: LayoutColumn, paint: Paint): boolean {
  if (isRuleColumn(column)) return true;
  return column.blocks.some((block) => Boolean(renderBlock(block, paint)));
}

function renderColumn(column: LayoutColumn, paint: Paint, widthPx: number): string {
  if (isRuleColumn(column)) {
    const fill = paintBackground(column.background, paint) || column.background;
    return `<td width="${widthPx}" valign="${column.valign}" style="width:${widthPx}px;background:${fill};font-size:0;line-height:0;padding:0">\u00a0</td>`;
  }
  const border = column.borderWidth > 0 && column.borderColor ? column.borderWidth * 2 : 0;
  const innerWidth = Math.max(8, widthPx - column.spacing.padding * 2 - border);
  const columnPaint = { ...paint, contentWidth: innerWidth };
  const blocks = column.blocks.map((block) => renderBlock(block, columnPaint)).filter(Boolean);
  if (!blocks.length) return "";
  const align = column.blocks.find((block) => block.style.align !== "left")?.style.align ?? "left";
  const inner = blocks
    .map((html, index) => `<tr><td align="${align}" style="padding-top:${index === 0 ? 0 : 2}px;text-align:${align}">${html}</td></tr>`)
    .join("");
  const table = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${widthPx}" style="border-collapse:collapse;width:${widthPx}px">${inner}</table>`;
  return `<td width="${widthPx}" valign="${column.valign}" style="width:${widthPx}px;${boxCss(column.background, column.borderWidth, column.borderColor, column.spacing.padding, column.spacing.margin, paint)}">${table}</td>`;
}

export function columnPixelWidths(row: LayoutRow, signatureWidth: number): number[] {
  const columns = row.columns;
  const gapTotal = row.gap * Math.max(0, columns.length - 1);
  const ruleWidth = 2;
  const ruleCount = columns.filter((column) => isRuleColumn(column)).length;
  const rowBorder = row.borderWidth > 0 && row.borderColor ? row.borderWidth * 2 : 0;
  const rowWidth = Math.max(40, signatureWidth - row.spacing.padding * 2 - rowBorder);
  const usable = Math.max(0, rowWidth - gapTotal - ruleCount * ruleWidth);
  const flexWeight = columns.reduce((sum, column) => sum + (isRuleColumn(column) ? 0 : column.width), 0) || 100;
  const widths = columns.map((column) => (isRuleColumn(column) ? ruleWidth : Math.max(4, Math.round((usable * column.width) / flexWeight))));
  const drift = usable - widths.reduce((sum, width, index) => sum + (isRuleColumn(columns[index]!) ? 0 : width), 0);
  const lastFlex = [...columns.keys()].reverse().find((index) => !isRuleColumn(columns[index]!));
  if (lastFlex !== undefined) widths[lastFlex] = Math.max(4, (widths[lastFlex] ?? 4) + drift);
  return widths;
}

function renderRow(row: LayoutRow, paint: Paint, rowIndex = 0): string {
  if (hidden(row.visibility, paint)) return "";
  // Drop image (and other) columns that render nothing so sent/preview HTML has no empty <td>.
  const columns = row.columns.filter((column) => columnHasContent(column, paint));
  if (!columns.length) return "";
  const rowGap = rowIndex > 0 ? "padding-top:10px;" : "";
  if (paint.mobile) {
    const stacked = columns
      .filter((column) => !isRuleColumn(column))
      .map((column, index) => {
        const cell = renderColumn(column, paint, paint.width);
        if (!cell) return "";
        const inner = cell.replace(/^<td\b[^>]*>/, "").replace(/<\/td>$/, "");
        const gap = index === 0 ? "" : "padding-top:8px;";
        return `<tr><td style="${gap}">${inner}</td></tr>`;
      })
      .join("");
    if (!stacked) return "";
    return `<tr><td valign="${row.valign}" style="${rowGap}${boxCss(row.background, row.borderWidth, row.borderColor, row.spacing.padding, row.spacing.margin, paint)}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${paint.width}" style="border-collapse:collapse;width:${paint.width}px">${stacked}</table></td></tr>`;
  }
  const gapTotal = row.gap * Math.max(0, columns.length - 1);
  const ruleWidth = 2;
  const ruleCount = columns.filter((column) => isRuleColumn(column)).length;
  const rowBorder = row.borderWidth > 0 && row.borderColor ? row.borderWidth * 2 : 0;
  const rowWidth = Math.max(40, paint.width - row.spacing.padding * 2 - rowBorder);
  const usable = Math.max(0, rowWidth - gapTotal - ruleCount * ruleWidth);
  const flexWeight = columns.reduce((sum, column) => sum + (isRuleColumn(column) ? 0 : column.width), 0) || 100;
  const cells: string[] = [];
  const widths = columns.map((column) => (isRuleColumn(column) ? ruleWidth : Math.max(4, Math.round((usable * column.width) / flexWeight))));
  const drift = usable - widths.reduce((sum, width, index) => sum + (isRuleColumn(columns[index]!) ? 0 : width), 0);
  const lastFlex = [...columns.keys()].reverse().find((index) => !isRuleColumn(columns[index]!));
  if (lastFlex !== undefined) widths[lastFlex] = Math.max(4, (widths[lastFlex] ?? 4) + drift);
  columns.forEach((column, index) => {
    const widthPx = widths[index] ?? 24;
    const cell = renderColumn(column, paint, widthPx);
    if (!cell) return;
    if (cells.length && row.gap > 0) {
      cells.push(`<td width="${row.gap}" style="width:${row.gap}px;font-size:0;line-height:0">\u00a0</td>`);
    }
    cells.push(cell);
  });
  if (!cells.length) return "";
  return `<tr><td valign="${row.valign}" style="${rowGap}${boxCss(row.background, row.borderWidth, row.borderColor, row.spacing.padding, row.spacing.margin, paint)}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${rowWidth}" style="border-collapse:collapse;width:${rowWidth}px"><tr>${cells.join("")}</tr></table></td></tr>`;
}

function signatureWidth(value: number | undefined, minimum = MIN_SIGNATURE_WIDTH): number {
  if (!Number.isFinite(value)) return DEFAULT_SIGNATURE_WIDTH;
  return Math.min(MAX_SIGNATURE_WIDTH, Math.max(minimum, Math.round(value as number)));
}

export function renderRows(rows: LayoutRow[], options: RenderOptions): string {
  const width = signatureWidth(options.width, options.columnPreview ? 40 : MIN_SIGNATURE_WIDTH);
  const paint: Paint = {
    width,
    contentWidth: width,
    person: options.person,
    brand: options.brand,
    appearance: options.appearance === "dark" ? "dark" : "light",
    mobile: options.mobile === true,
    variantReply: options.variant === "reply",
    darkColors: resolveDarkModeColors(options.darkMode ?? defaultDarkModeColors(), options.brand),
    galleryPlaceholders: options.galleryPlaceholders === true,
  };
  const surface = paint.appearance === "dark" ? DARK_SURFACE : LIGHT_SURFACE;
  const body = rows.map((row, index) => renderRow(row, paint, index)).join("");
  return sanitizeHtml(
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${width}" style="border-collapse:collapse;width:${width}px;background:${surface}">${body}</table>`,
  );
}

export function renderHtml(doc: SignatureDocument, options: RenderOptions): string {
  const rows = options.variant === "reply" ? doc.reply : doc.newMessage;
  return renderRows(rows, { ...options, darkMode: options.darkMode ?? doc.darkMode, width: options.width ?? doc.width });
}

export function renderBlocks(rows: LayoutRow[], person: Person, brand: BrandKit, appearance: RenderAppearance = "light"): string {
  return renderRows(rows, { person, brand, variant: "newMessage", appearance });
}
