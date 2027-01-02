import { FIELD_TOKENS } from "../model/tokens.ts";

const TOKEN_RE = /\{\{\s*([a-z0-9_]+)\s*\}\}/gi;

export function tokenLabel(key: string): string {
  return FIELD_TOKENS.find((token) => token.key === key)?.label ?? key;
}

export function soleToken(value: string): string | null {
  const match = value.trim().match(/^\{\{\s*([a-z0-9_]+)\s*\}\}$/i);
  return match?.[1] ?? null;
}

export function fillTokenEditor(node: HTMLElement, content: string): void {
  node.replaceChildren();
  let last = 0;
  for (const match of content.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > last) node.append(document.createTextNode(content.slice(last, index)));
    const key = match[1] ?? "";
    const chip = document.createElement("span");
    chip.className = "sod-token-chip";
    chip.contentEditable = "false";
    chip.dataset.token = key;
    chip.textContent = tokenLabel(key);
    node.append(chip);
    last = index + match[0].length;
  }
  if (last < content.length) node.append(document.createTextNode(content.slice(last)));
}

export function readTokenEditor(node: HTMLElement): string {
  let out = "";
  const walk = (current: Node) => {
    if (current.nodeType === Node.TEXT_NODE) {
      out += current.textContent ?? "";
      return;
    }
    if (current instanceof HTMLElement && current.dataset.token) {
      out += `{{${current.dataset.token}}}`;
      return;
    }
    current.childNodes.forEach(walk);
  };
  node.childNodes.forEach(walk);
  return out.replaceAll("\u00a0", " ");
}
