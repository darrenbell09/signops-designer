import { cloneDocument } from "../model/parse.ts";
import { findBlock } from "../model/layout.ts";
import { activeTree, updateBlock, withTree } from "../model/ops.ts";
import type { RenderVariant, SignatureDocument } from "../model/types.ts";

export type EditSession = {
  origin: SignatureDocument | null;
};

export function createEditSession(): EditSession {
  return { origin: null };
}

export function readBlockText(doc: SignatureDocument, variant: RenderVariant, id: string): string | null {
  const block = findBlock(activeTree(doc, variant), id);
  if (!block || (block.type !== "text" && block.type !== "legal")) return null;
  return block.content;
}

export function writeBlockText(
  doc: SignatureDocument,
  variant: RenderVariant,
  id: string,
  content: string,
): SignatureDocument {
  const current = readBlockText(doc, variant, id);
  if (current === null || current === content) return doc;
  return withTree(doc, variant, updateBlock(activeTree(doc, variant), id, { content }));
}

export function beginEdit(session: EditSession, doc: SignatureDocument): void {
  if (!session.origin) session.origin = cloneDocument(doc);
}

export function draftEdit(
  session: EditSession,
  doc: SignatureDocument,
  variant: RenderVariant,
  id: string,
  content: string,
): SignatureDocument {
  beginEdit(session, doc);
  return writeBlockText(doc, variant, id, content);
}

export function commitEdit(session: EditSession, doc: SignatureDocument): { changed: boolean; origin: SignatureDocument | null } {
  const origin = session.origin;
  session.origin = null;
  if (!origin) return { changed: false, origin: null };
  return { changed: JSON.stringify(origin) !== JSON.stringify(doc), origin };
}
