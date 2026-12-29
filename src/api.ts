import { checkDeliverability } from "./checks/deliverability.ts";
import { isDarkLogoOnTransparent } from "./checks/darkLogo.ts";
import { duplicateBlock, moveBlock, removeBlock, siblingIndex } from "./model/ops.ts";
import { cloneDocument, parseDocument, serializeDocument } from "./model/parse.ts";
import { STARTERS, blankDocument, starterById } from "./model/starters.ts";
import { SAMPLE_BRAND, SAMPLE_PERSON, fieldCatalog } from "./model/tokens.ts";
import type { BrandKit, Person, RenderAppearance, RenderVariant, SignatureDocument } from "./model/types.ts";
import { renderHtml } from "./render/html.ts";
import { renderText } from "./render/text.ts";
import { sanitizeHtml } from "./sanitize/html.ts";

export type RenderRequest = {
  document: unknown;
  person?: Person;
  brand?: BrandKit;
  variant?: RenderVariant;
  appearance?: RenderAppearance;
};

export function loadDocument(input: unknown): SignatureDocument {
  return parseDocument(input);
}

export function saveDocument(doc: SignatureDocument): string {
  return serializeDocument(parseDocument(doc));
}

export function renderSignature(request: RenderRequest): { html: string; text: string } {
  const document = parseDocument(request.document);
  const options = {
    person: request.person ?? SAMPLE_PERSON,
    brand: request.brand ?? SAMPLE_BRAND,
    variant: request.variant ?? "newMessage",
    appearance: request.appearance ?? "light",
  };
  return {
    html: renderHtml(document, options),
    text: renderText(document, options),
  };
}

export {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  STARTERS,
  blankDocument,
  checkDeliverability,
  cloneDocument,
  fieldCatalog,
  duplicateBlock,
  isDarkLogoOnTransparent,
  moveBlock,
  removeBlock,
  sanitizeHtml,
  siblingIndex,
  starterById,
};
