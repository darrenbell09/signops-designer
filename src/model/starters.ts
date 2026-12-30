import { defaultDarkModeColors } from "./darkMode.ts";
import { newId } from "./ids.ts";
import { createColumn, createRow, rowFromBlocks } from "./layout.ts";
import { createBlock } from "./ops.ts";
import { createSocialItem } from "./social.ts";
import { defaultStyle } from "./style.ts";
import { SCHEMA_VERSION, type Block, type LayoutRow, type SignatureDocument, type SocialNetwork } from "./types.ts";

function text(id: string, content: string, style: Parameters<typeof defaultStyle>[0] = {}): Block {
  const block = createBlock("text");
  if (block.type !== "text") return block;
  return { ...block, id, content, style: defaultStyle(style) };
}

function contact(id: string, fields: string[], layout: "inline" | "stack" = "stack"): Block {
  const block = createBlock("contact");
  if (block.type !== "contact") return block;
  return { ...block, id, fields, layout, style: defaultStyle({ fontSize: 12, color: "muted" }) };
}

function logo(id: string): Block {
  const block = createBlock("logo");
  if (block.type !== "logo") return block;
  return { ...block, id, width: 52 };
}

function photo(id: string, size: number): Block {
  const block = createBlock("photo");
  if (block.type !== "photo") return block;
  return { ...block, id, size };
}

function divider(id: string, color: "primary" | "accent" | "muted" = "primary"): Block {
  const block = createBlock("divider");
  if (block.type !== "divider") return block;
  return { ...block, id, style: defaultStyle({ color, paddingY: 6 }) };
}

function social(id: string, networks: SocialNetwork[]): Block {
  const block = createBlock("social");
  if (block.type !== "social") return block;
  return { ...block, id, networks: networks.map((network) => createSocialItem(network)) };
}

function banner(id: string): Block {
  const block = createBlock("banner");
  if (block.type !== "banner") return block;
  return { ...block, id, label: "See this quarter's briefing", href: "{{website_url}}" };
}

function legal(id: string, content: string): Block {
  const block = createBlock("legal");
  if (block.type !== "legal") return block;
  return { ...block, id, content, style: defaultStyle({ color: "muted", fontSize: 11 }) };
}

function spacer(id: string): Block {
  const block = createBlock("spacer");
  if (block.type !== "spacer") return block;
  return { ...block, id, height: 8 };
}

function stack(blocks: Block[]): LayoutRow {
  const row = rowFromBlocks(blocks);
  return { ...row, id: newId("row") };
}

function split(left: Block[], right: Block[], widths: [number, number] = [40, 60]): LayoutRow {
  return createRow([createColumn(left, widths[0]), createColumn(right, widths[1])]);
}

function doc(id: string, name: string, newMessage: LayoutRow[], reply: LayoutRow[]): SignatureDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    name,
    brandKitId: "brightharbor",
    darkMode: defaultDarkModeColors(),
    newMessage,
    reply,
    updatedAt: "2026-12-29T00:00:00.000Z",
  };
}

const replyCompact: LayoutRow[] = [
  stack([
    text("r_name", "{{display_name}}", { bold: true, fontSize: 13, paddingY: 1 }),
    text("r_title", "{{job_title}} · {{company}}", { color: "muted", fontSize: 12, paddingY: 1 }),
    contact("r_contact", ["email", "phone"], "inline"),
  ]),
];

export const STARTERS: { id: string; name: string; blurb: string; document: SignatureDocument }[] = [
  {
    id: "blank",
    name: "Blank",
    blurb: "One empty row. Add blocks when you are ready.",
    document: doc("starter-blank", "Blank", [createRow([createColumn([], 100)])], [createRow([createColumn([], 100)])]),
  },
  {
    id: "classic",
    name: "Classic details",
    blurb: "Logo, photo beside identity, social icons, and a banner.",
    document: doc("starter-classic", "Classic details", [
      stack([logo("c_logo")]),
      split(
        [photo("c_photo", 68)],
        [
          text("c_name", "{{display_name}}", { bold: true, fontSize: 18, color: "primary", paddingY: 0 }),
          text("c_title", "{{job_title}} · {{department}}", { color: "muted", fontSize: 13, paddingY: 2 }),
          contact("c_contact", ["email", "phone", "mobile"]),
        ],
      ),
      stack([divider("c_div"), social("c_social", ["linkedin", "x", "website"]), banner("c_banner")]),
    ], replyCompact),
  },
  {
    id: "rail",
    name: "Photo and brand rail",
    blurb: "Photo on the left, identity and contact on the right.",
    document: doc("starter-rail", "Photo and brand rail", [
      split(
        [photo("rail_photo", 76)],
        [
          text("rail_name", "{{display_name}}", { bold: true, fontSize: 17, color: "primary" }),
          text("rail_title", "{{job_title}} · {{office}}", { color: "muted", fontSize: 12 }),
          contact("rail_contact", ["email", "phone", "website_url"]),
        ],
      ),
      stack([divider("rail_div", "accent"), logo("rail_logo")]),
    ], replyCompact),
  },
  {
    id: "compact",
    name: "Compact reply",
    blurb: "A short identity line for replies and forwards.",
    document: doc("starter-compact", "Compact reply", replyCompact, replyCompact),
  },
  {
    id: "minimal",
    name: "Minimal text",
    blurb: "No images. Readable when a client blocks pictures.",
    document: doc("starter-minimal", "Minimal text", [
      stack([
        text("m_name", "{{display_name}}", { bold: true, fontSize: 16, paddingY: 1 }),
        text("m_title", "{{job_title}} · {{department}}", { color: "muted", fontSize: 13, paddingY: 1 }),
        divider("m_div", "muted"),
        contact("m_contact", ["email", "phone", "website_url"]),
      ]),
    ], replyCompact),
  },
  {
    id: "promo",
    name: "Social and banner",
    blurb: "Identity, social links, and one call to action.",
    document: doc("starter-promo", "Social and banner", [
      stack([
        logo("p_logo"),
        text("p_name", "{{display_name}}", { bold: true, fontSize: 16, color: "primary", paddingY: 4 }),
        text("p_title", "{{job_title}} · {{company}}", { color: "muted", fontSize: 12, paddingY: 1 }),
        contact("p_contact", ["email", "phone"], "inline"),
        social("p_social", ["linkedin", "website"]),
        spacer("p_space"),
        banner("p_banner"),
      ]),
    ], replyCompact),
  },
  {
    id: "legal",
    name: "Legal notice",
    blurb: "Short identity block above a confidentiality notice.",
    document: doc("starter-legal", "Legal notice", [
      stack([
        text("l_name", "{{display_name}}", { bold: true, fontSize: 15, color: "primary", paddingY: 1 }),
        text("l_title", "{{job_title}} · {{company}}", { color: "muted", fontSize: 12, paddingY: 1 }),
        contact("l_contact", ["email", "phone"], "inline"),
        divider("l_div"),
        legal("l_legal", "{{brand_name}}: This message is confidential and intended only for the named recipient."),
      ]),
    ], replyCompact),
  },
  {
    id: "executive",
    name: "Executive offices",
    blurb: "Title, office, and several contact lines.",
    document: doc("starter-exec", "Executive offices", [
      stack([
        logo("e_logo"),
        text("e_name", "{{display_name}}", { bold: true, fontSize: 18, color: "primary", paddingY: 6 }),
        text("e_title", "{{job_title}}", { fontSize: 13, paddingY: 1 }),
        text("e_office", "{{office}} · {{company}}", { color: "muted", fontSize: 12, paddingY: 1 }),
        divider("e_div", "accent"),
        contact("e_contact", ["phone", "mobile", "email", "website_url"]),
        social("e_social", ["linkedin"]),
      ]),
    ], replyCompact),
  },
];

export function starterById(id: string): SignatureDocument {
  const found = STARTERS.find((item) => item.id === id) ?? STARTERS.find((item) => item.id === "classic") ?? STARTERS[0];
  if (!found) throw new Error("No starters defined");
  return JSON.parse(JSON.stringify(found.document)) as SignatureDocument;
}

export function blankDocument(name = "Untitled signature"): SignatureDocument {
  const blank = STARTERS.find((item) => item.id === "blank");
  if (!blank) throw new Error("Blank starter is missing");
  const document = JSON.parse(JSON.stringify(blank.document)) as SignatureDocument;
  return { ...document, id: `sig_${Date.now().toString(36)}`, name };
}
