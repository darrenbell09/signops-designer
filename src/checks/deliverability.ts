import { unknownTokens } from "../model/tokens.ts";
import type { Block, BrandKit, DeliverabilityWarning, SignatureDocument } from "../model/types.ts";

const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly"];

function walk(blocks: Block[], visit: (block: Block) => void): void {
  for (const block of blocks) {
    visit(block);
    if (block.type === "columns") {
      walk(block.columns[0], visit);
      walk(block.columns[1], visit);
    }
  }
}

export function checkDeliverability(
  doc: SignatureDocument,
  html: string,
  brand: BrandKit,
): DeliverabilityWarning[] {
  const warnings: DeliverabilityWarning[] = [];
  if (html.length > 10_000) {
    warnings.push({
      code: "html_too_large",
      blockId: null,
      message: "Rendered HTML is over 10,000 characters. Some webmail clients clip long signatures.",
    });
  }
  const links = html.match(/href="/g)?.length ?? 0;
  if (links > 8) {
    warnings.push({
      code: "too_many_links",
      blockId: null,
      message: "This signature has more than 8 links. Extra links raise spam-filter scores.",
    });
  }
  for (const host of SHORTENERS) {
    if (html.includes(host)) {
      warnings.push({
        code: "url_shortener",
        blockId: null,
        message: `A link uses the shortener ${host}. Use the full https URL.`,
      });
    }
  }
  const trees = [...doc.newMessage, ...doc.reply];
  let hasImage = false;
  walk(trees, (block) => {
    if (block.type === "logo" || block.type === "photo" || block.type === "banner") hasImage = true;
    if (block.type === "text" || block.type === "legal") {
      for (const key of unknownTokens(block.content)) {
        warnings.push({
          code: "unknown_token",
          blockId: block.id,
          message: `{{${key}}} is not a known directory field.`,
        });
      }
    }
    if (block.type === "banner" && block.href.includes("bit.ly")) {
      warnings.push({
        code: "url_shortener",
        blockId: block.id,
        message: "The banner link uses a URL shortener.",
      });
    }
  });
  if (hasImage && doc.reply.length === 0) {
    warnings.push({
      code: "images_without_compact",
      blockId: null,
      message: "Images are present and the reply layout is empty. Add a compact reply signature.",
    });
  }
  let logoId: string | null = null;
  walk(trees, (block) => {
    if (!logoId && block.type === "logo") logoId = block.id;
  });
  if (brand.logoDarkOnTransparent && brand.logoUrl && logoId) {
    warnings.push({
      code: "dark_logo_dark_mode",
      blockId: logoId,
      message:
        "The logo is dark on a transparent background and may disappear in dark mode. Add a light outline or place it on a solid light background.",
    });
  }
  return warnings;
}
