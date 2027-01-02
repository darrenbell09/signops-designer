const ALLOWED_TAGS = new Set([
  "table",
  "tbody",
  "tr",
  "td",
  "a",
  "img",
  "span",
  "br",
  "strong",
  "em",
  "p",
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  table: new Set(["role", "cellpadding", "cellspacing", "border", "width", "style"]),
  tbody: new Set([]),
  tr: new Set([]),
  td: new Set(["width", "align", "valign", "style", "colspan"]),
  a: new Set(["href", "style", "target", "rel", "aria-label"]),
  img: new Set(["src", "alt", "width", "height", "style", "border"]),
  span: new Set(["style"]),
  br: new Set([]),
  strong: new Set(["style"]),
  em: new Set(["style"]),
  p: new Set(["style"]),
};

const SAFE_STYLE = /^(?:(?:color|background(?:-color)?|font(?:-family|-size|-weight|-style)?|text-decoration|text-align|line-height|padding(?:-(?:top|right|bottom|left))?|margin(?:-(?:top|right|bottom|left))?|border(?:-(?:top|right|bottom|left|collapse|spacing|radius|style|width|color))?|width|height|max-width|display|vertical-align|letter-spacing|object-fit|object-position)\s*:\s*[^;]+;?\s*)+$/i;

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function decodeText(value: string): string {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&nbsp;", "\u00a0")
    .replaceAll("&amp;", "&");
}

const MAILTO = /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i;

export function safeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    if (url.protocol === "https:") return url.toString();
    if (url.protocol === "mailto:" && MAILTO.test(trimmed)) return trimmed;
    return "";
  } catch {
    return "";
  }
}

const RELATIVE_IMAGE = /^\.\/[A-Za-z0-9][A-Za-z0-9._/-]*\.(?:svg|png|jpe?g|gif|webp)$/i;
const DATA_IMAGE = /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export function safeImageSrc(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("..") || trimmed.startsWith("//")) return "";
  if (RELATIVE_IMAGE.test(trimmed)) return trimmed;
  if (trimmed.length <= 180_000 && DATA_IMAGE.test(trimmed)) return trimmed;
  const absolute = safeUrl(trimmed);
  return absolute.startsWith("https:") ? absolute : "";
}

function sanitizeStyle(value: string): string {
  const compact = value.replace(/\s+/g, " ").trim();
  if (!compact) return "";
  if (/expression|javascript|behavior|@import|url\s*\(/i.test(compact)) return "";
  return SAFE_STYLE.test(compact) ? compact : "";
}

function sanitizeAttr(tag: string, name: string, value: string): string | null {
  const allowed = ALLOWED_ATTRS[tag];
  if (!allowed || !allowed.has(name)) return null;
  if (name.startsWith("on")) return null;
  if (name === "href") {
    const url = safeUrl(value);
    return url ? url : null;
  }
  if (name === "src") {
    const url = safeImageSrc(value);
    return url ? url : null;
  }
  if (name === "style") {
    const style = sanitizeStyle(value);
    return style ? style : null;
  }
  if (name === "target") return value === "_blank" ? "_blank" : null;
  if (name === "rel") return "noopener noreferrer";
  if (name === "aria-label") return /^[A-Za-z0-9 .'-]{1,40}$/.test(value) ? value : null;
  if (/[<>"]/.test(value)) return null;
  return value;
}

type Token =
  | { kind: "text"; value: string }
  | { kind: "open"; tag: string; attrs: [string, string][]; selfClosing: boolean }
  | { kind: "close"; tag: string };

function tokenize(html: string): Token[] {
  const tokens: Token[] = [];
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>|([^<]+)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    if (match[0].startsWith("<!--")) continue;
    if (match[3] !== undefined) {
      tokens.push({ kind: "text", value: match[3] });
      continue;
    }
    const tag = (match[1] ?? "").toLowerCase();
    const rawAttrs = match[2] ?? "";
    if (match[0].startsWith("</")) {
      tokens.push({ kind: "close", tag });
      continue;
    }
    const attrs: [string, string][] = [];
    const attrRe = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let attrMatch: RegExpExecArray | null;
    while ((attrMatch = attrRe.exec(rawAttrs))) {
      const name = (attrMatch[1] ?? "").toLowerCase();
      const value = decodeText(attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "");
      attrs.push([name, value]);
    }
    const selfClosing = /\/\s*$/.test(rawAttrs) || tag === "img" || tag === "br";
    tokens.push({ kind: "open", tag, attrs, selfClosing });
  }
  return tokens;
}

export function sanitizeHtml(input: string): string {
  if (!input) return "";
  const tokens = tokenize(input);
  const out: string[] = [];
  const stack: string[] = [];
  for (const token of tokens) {
    if (token.kind === "text") {
      out.push(escapeHtml(decodeText(token.value)));
      continue;
    }
    if (!ALLOWED_TAGS.has(token.tag)) continue;
    if (token.kind === "close") {
      if (stack.at(-1) === token.tag) {
        stack.pop();
        out.push(`</${token.tag}>`);
      }
      continue;
    }
    const attrs: string[] = [];
    let hasBlankTarget = false;
    let hasRel = false;
    for (const [name, value] of token.attrs) {
      const clean = sanitizeAttr(token.tag, name, value);
      if (clean === null) continue;
      if (name === "target" && clean === "_blank") hasBlankTarget = true;
      if (name === "rel") hasRel = true;
      attrs.push(`${name}="${escapeHtml(clean)}"`);
    }
    if (token.tag === "a" && hasBlankTarget && !hasRel) {
      attrs.push(`rel="noopener noreferrer"`);
    }
    const attrText = attrs.length ? ` ${attrs.join(" ")}` : "";
    if (token.selfClosing) {
      out.push(`<${token.tag}${attrText} />`);
    } else {
      stack.push(token.tag);
      out.push(`<${token.tag}${attrText}>`);
    }
  }
  while (stack.length) {
    const tag = stack.pop();
    if (tag) out.push(`</${tag}>`);
  }
  return out.join("");
}
