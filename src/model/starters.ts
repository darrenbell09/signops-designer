import { defaultDarkModeColors } from "./darkMode.ts";
import { newId } from "./ids.ts";
import { createColumn, createRow, rowFromBlocks } from "./layout.ts";
import { createBlock } from "./ops.ts";
import { createSocialItem } from "./social.ts";
import { defaultStyle } from "./style.ts";
import {
  SCHEMA_VERSION,
  type Block,
  type LayoutColumn,
  type LayoutRow,
  type SignatureDocument,
  type SocialNetwork,
} from "./types.ts";

function text(id: string, content: string, style: Parameters<typeof defaultStyle>[0] = {}): Block {
  const block = createBlock("text");
  if (block.type !== "text") return block;
  return { ...block, id, content, style: defaultStyle(style) };
}

function contact(
  id: string,
  fields: string[],
  layout: "inline" | "stack" = "stack",
  extra: Partial<Extract<Block, { type: "contact" }>> = {},
): Block {
  const block = createBlock("contact");
  if (block.type !== "contact") return block;
  return { ...block, id, fields, layout, style: defaultStyle({ fontSize: 12, color: "muted" }), ...extra };
}

function logo(id: string, width = 52): Block {
  const block = createBlock("logo");
  if (block.type !== "logo") return block;
  return { ...block, id, width };
}

function photo(id: string, size: number, radius = 0): Block {
  const block = createBlock("photo");
  if (block.type !== "photo") return block;
  return { ...block, id, size, radius };
}

function divider(id: string, color: "primary" | "accent" | "muted" = "primary", widthPercent = 100): Block {
  const block = createBlock("divider");
  if (block.type !== "divider") return block;
  return { ...block, id, widthPercent, style: defaultStyle({ color, paddingY: 6 }) };
}

function social(id: string, networks: SocialNetwork[], iconStyle: "brand" | "mono" | "badge-circle" | "badge-square" = "brand"): Block {
  const block = createBlock("social");
  if (block.type !== "social") return block;
  return { ...block, id, iconStyle, networks: networks.map((network) => createSocialItem(network)) };
}

function banner(id: string, label: string, mode: "button" | "image" = "button"): Block {
  const block = createBlock("banner");
  if (block.type !== "banner") return block;
  return { ...block, id, mode, label, href: "{{website_url}}" };
}

function legal(id: string, content: string, extra: Parameters<typeof defaultStyle>[0] = {}): Block {
  const block = createBlock("legal");
  if (block.type !== "legal") return block;
  return { ...block, id, content, style: defaultStyle({ color: "muted", fontSize: 11, ...extra }) };
}

function spacer(id: string, height = 8): Block {
  const block = createBlock("spacer");
  if (block.type !== "spacer") return block;
  return { ...block, id, height };
}

function stack(blocks: Block[]): LayoutRow {
  const row = rowFromBlocks(blocks);
  return { ...row, id: newId("row") };
}

function split(left: Block[], right: Block[], widths: [number, number] = [40, 60], gap = 12): LayoutRow {
  return { ...createRow([createColumn(left, widths[0]), createColumn(right, widths[1])]), gap };
}

function cols(columns: { blocks: Block[]; width: number; borderColor?: string; borderWidth?: number; background?: string }[], gap = 12): LayoutRow {
  const built: LayoutColumn[] = columns.map((column) => ({
    ...createColumn(column.blocks, column.width),
    borderColor: column.borderColor ?? "",
    borderWidth: column.borderWidth ?? 0,
    background: column.background ?? "",
  }));
  return { ...createRow(built), gap };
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
    blurb: "One empty row. Drag blocks onto the canvas.",
    document: doc("starter-blank", "Blank", [createRow([createColumn([], 100)])], [createRow([createColumn([], 100)])]),
  },
  {
    id: "classic",
    name: "Photo-left classic",
    blurb: "Portrait beside identity, social icons, and a campaign banner.",
    document: doc("starter-classic", "Photo-left classic", [
      stack([logo("c_logo")]),
      split(
        [photo("c_photo", 72)],
        [
          text("c_name", "{{display_name}}", { bold: true, fontSize: 18, color: "primary", paddingY: 0 }),
          text("c_title", "{{job_title}} · {{department}}", { color: "muted", fontSize: 13, paddingY: 2 }),
          contact("c_contact", ["email", "phone", "mobile"]),
        ],
        [34, 66],
      ),
      stack([divider("c_div"), social("c_social", ["linkedin", "x", "website"]), banner("c_banner", "See this quarter's briefing")]),
    ], replyCompact),
  },
  {
    id: "logo-left",
    name: "Logo-left corporate",
    blurb: "Brand mark in a left rail, with name, title, and contact on the right.",
    document: doc("starter-logo-left", "Logo-left corporate", [
      cols(
        [
          { blocks: [logo("ll_logo", 64), spacer("ll_sp", 6), social("ll_social", ["linkedin", "website"], "mono")], width: 28 },
          {
            blocks: [
              text("ll_name", "{{display_name}}", { bold: true, fontSize: 17, color: "ink", letterSpacing: 0.2 }),
              text("ll_title", "{{job_title}}", { fontSize: 12, color: "primary", paddingY: 1 }),
              text("ll_dept", "{{department}} · {{office}}", { fontSize: 12, color: "muted", paddingY: 1 }),
              divider("ll_div", "muted", 80),
              contact("ll_contact", ["email", "phone", "website_url"], "stack", { labelStyle: "short" }),
            ],
            width: 72,
          },
        ],
        14,
      ),
    ], replyCompact),
  },
  {
    id: "centered",
    name: "Centered minimalist",
    blurb: "A quiet, centered identity with no photo and a hairline rule.",
    document: doc("starter-centered", "Centered minimalist", [
      stack([
        text("ce_name", "{{display_name}}", { bold: true, fontSize: 18, align: "center", letterSpacing: 1.2, paddingY: 2 }),
        text("ce_title", "{{job_title}}", { fontSize: 12, color: "muted", align: "center", letterSpacing: 0.8, paddingY: 1 }),
        divider("ce_div", "muted", 36),
        { ...contact("ce_contact", ["email", "phone", "website_url"], "inline"), style: defaultStyle({ fontSize: 12, color: "muted", align: "center" }) },
        { ...social("ce_social", ["linkedin", "website"], "mono"), style: defaultStyle({ align: "center" }) },
      ]),
    ], replyCompact),
  },
  {
    id: "split-divider",
    name: "Two-column divider",
    blurb: "Identity on the left, contact on the right, split by a vertical rule.",
    document: doc("starter-split", "Two-column divider", [
      stack([logo("sd_logo", 48)]),
      cols(
        [
          {
            blocks: [
              text("sd_name", "{{display_name}}", { bold: true, fontSize: 16, color: "primary" }),
              text("sd_title", "{{job_title}}", { fontSize: 12, color: "muted", paddingY: 1 }),
              text("sd_office", "{{office}}", { fontSize: 12, color: "muted", paddingY: 1 }),
            ],
            width: 48,
          },
          { blocks: [spacer("sd_rule", 8)], width: 2, background: "#0B3D2E" },
          {
            blocks: [
              contact("sd_contact", ["email", "phone", "mobile", "website_url"], "stack", { labelStyle: "full" }),
              social("sd_social", ["linkedin", "x"], "badge-circle"),
            ],
            width: 50,
          },
        ],
        10,
      ),
    ], replyCompact),
  },
  {
    id: "promo",
    name: "Banner-forward marketing",
    blurb: "Campaign banner first, then identity, social proof, and a short CTA.",
    document: doc("starter-promo", "Banner-forward marketing", [
      stack([banner("p_hero", "See this quarter's briefing", "image")]),
      split(
        [logo("p_logo", 48)],
        [
          text("p_name", "{{display_name}}", { bold: true, fontSize: 16, color: "primary", paddingY: 2 }),
          text("p_title", "{{job_title}} · {{company}}", { color: "muted", fontSize: 12, paddingY: 1 }),
          contact("p_contact", ["email", "phone"], "inline"),
        ],
        [26, 74],
      ),
      stack([social("p_social", ["linkedin", "instagram", "website"]), banner("p_banner", "Book a 20-minute briefing")]),
    ], replyCompact),
  },
  {
    id: "compact",
    name: "Compact reply",
    blurb: "A short identity line for replies and forwards.",
    document: doc("starter-compact", "Compact reply", replyCompact, replyCompact),
  },
  {
    id: "legal",
    name: "Legal and finance formal",
    blurb: "Serif identity, conservative contact, and a full confidentiality notice.",
    document: doc("starter-legal", "Legal and finance formal", [
      stack([
        text("l_firm", "{{company}}", { font: "georgia", fontSize: 11, color: "muted", letterSpacing: 1.4, paddingY: 1 }),
        text("l_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 17, color: "ink", paddingY: 2 }),
        text("l_title", "{{job_title}}", { font: "georgia", fontSize: 12, color: "muted", paddingY: 1 }),
        divider("l_div", "muted"),
        contact("l_contact", ["email", "phone"], "stack", { labelStyle: "full" }),
        spacer("l_sp", 6),
        legal("l_legal", "{{brand_name}}: This message is confidential and intended only for the named recipient. If you received it in error, please notify the sender and delete it.", { font: "georgia", fontSize: 10 }),
      ]),
    ], replyCompact),
  },
  {
    id: "agency",
    name: "Creative agency",
    blurb: "Oversized name, accent rule, and a studio-style contact strip.",
    document: doc("starter-agency", "Creative agency", [
      stack([
        text("a_kicker", "{{company}}  ·  {{department}}", { fontSize: 10, color: "accent", letterSpacing: 1.6, bold: true, paddingY: 1 }),
        text("a_name", "{{display_name}}", { bold: true, fontSize: 22, color: "ink", letterSpacing: -0.4, paddingY: 2 }),
        text("a_title", "{{job_title}}", { fontSize: 13, color: "muted", paddingY: 1 }),
        divider("a_div", "accent", 42),
      ]),
      split(
        [contact("a_contact", ["email", "phone", "website_url"], "stack")],
        [social("a_social", ["instagram", "linkedin", "website"], "badge-square")],
        [58, 42],
        10,
      ),
      stack([banner("a_banner", "View the latest work")]),
    ], replyCompact),
  },
  {
    id: "realty",
    name: "Real estate listing",
    blurb: "Headshot, licence line, and a listing call to action.",
    document: doc("starter-realty", "Real estate listing", [
      split(
        [photo("re_photo", 84, 4)],
        [
          text("re_name", "{{display_name}}", { bold: true, fontSize: 17, color: "primary", paddingY: 0 }),
          text("re_title", "{{job_title}} · {{company}}", { fontSize: 12, color: "muted", paddingY: 1 }),
          text("re_office", "{{office}} office", { fontSize: 12, color: "ink", paddingY: 1 }),
          contact("re_contact", ["mobile", "email", "website_url"], "stack", { icons: true }),
        ],
        [32, 68],
      ),
      stack([
        divider("re_div", "accent"),
        banner("re_banner", "See this week's listings"),
        social("re_social", ["facebook", "instagram", "linkedin"]),
      ]),
    ], replyCompact),
  },
  {
    id: "clinic",
    name: "Healthcare practice",
    blurb: "Calm identity, appointment CTA, and a short patient-privacy line.",
    document: doc("starter-clinic", "Healthcare practice", [
      stack([logo("cl_logo", 44)]),
      cols(
        [
          { blocks: [photo("cl_photo", 70, 70)], width: 30 },
          {
            blocks: [
              text("cl_name", "{{display_name}}", { bold: true, fontSize: 16, color: "primary" }),
              text("cl_title", "{{job_title}} · {{department}}", { fontSize: 12, color: "muted", paddingY: 1 }),
              contact("cl_contact", ["phone", "email", "website_url"], "stack", { labelStyle: "short" }),
            ],
            width: 70,
          },
        ],
        12,
      ),
      stack([
        banner("cl_banner", "Book an appointment"),
        legal("cl_legal", "Please do not send medical details by email. Call the practice for urgent matters."),
      ]),
    ], replyCompact),
  },
  {
    id: "field",
    name: "Construction and field",
    blurb: "High-contrast identity, site phone first, and a quote request banner.",
    document: doc("starter-field", "Construction and field", [
      {
        ...stack([
          text("f_company", "{{company}}", { bold: true, fontSize: 11, color: "accent", letterSpacing: 1.2, paddingY: 2 }),
          text("f_name", "{{display_name}}", { bold: true, fontSize: 18, color: "ink", paddingY: 1 }),
          text("f_title", "{{job_title}} · {{office}}", { fontSize: 12, color: "muted", paddingY: 1 }),
        ]),
        background: "#F4F6F6",
        spacing: { padding: 8, margin: 0 },
      },
      stack([
        contact("f_contact", ["mobile", "phone", "email"], "stack", { labelStyle: "full", icons: true }),
        banner("f_banner", "Request a site visit"),
        social("f_social", ["linkedin", "website"], "mono"),
      ]),
    ], replyCompact),
  },
  {
    id: "executive",
    name: "Executive",
    blurb: "Quiet logo, generous type, office line, and a single network.",
    document: doc("starter-exec", "Executive", [
      stack([
        logo("e_logo", 56),
        spacer("e_sp", 8),
        text("e_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 20, color: "ink", paddingY: 4 }),
        text("e_title", "{{job_title}}", { fontSize: 13, paddingY: 1 }),
        text("e_office", "{{office}}  ·  {{company}}", { color: "muted", fontSize: 12, paddingY: 1 }),
        divider("e_div", "accent", 28),
        contact("e_contact", ["phone", "mobile", "email", "website_url"], "stack"),
        social("e_social", ["linkedin"], "mono"),
      ]),
    ], replyCompact),
  },
  {
    id: "rail",
    name: "Photo and brand rail",
    blurb: "Photo on the left, identity and contact on the right, logo underneath.",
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
