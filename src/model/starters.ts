import { defaultStyle } from "./style.ts";
import { SCHEMA_VERSION, type Block, type SignatureDocument } from "./types.ts";

function block<T extends Block>(value: T): T {
  return value;
}

function doc(id: string, name: string, newMessage: Block[], reply: Block[]): SignatureDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    name,
    brandKitId: "northline",
    newMessage,
    reply,
    updatedAt: "2026-12-29T00:00:00.000Z",
  };
}

const replyCompact: Block[] = [
  block({
    id: "r_name",
    type: "text",
    style: defaultStyle({ bold: true, fontSize: 13 }),
    content: "{{display_name}} · {{job_title}}",
  }),
  block({
    id: "r_contact",
    type: "contact",
    style: defaultStyle({ color: "muted", fontSize: 12 }),
    fields: ["email", "phone"],
    separator: " · ",
    layout: "inline",
  }),
];

export const STARTERS: { id: string; name: string; blurb: string; document: SignatureDocument }[] = [
  {
    id: "classic",
    name: "Classic details",
    blurb: "Logo, name, contact rows, and social links.",
    document: doc("starter-classic", "Classic details", [
      block({ id: "c_logo", type: "logo", style: defaultStyle(), width: 120, href: "{{website_url}}" }),
      block({
        id: "c_name",
        type: "text",
        style: defaultStyle({ bold: true, fontSize: 16, color: "primary" }),
        content: "{{display_name}}",
      }),
      block({
        id: "c_title",
        type: "text",
        style: defaultStyle({ color: "muted" }),
        content: "{{job_title}} · {{company}}",
      }),
      block({
        id: "c_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12 }),
        fields: ["email", "phone", "mobile", "website_url"],
        separator: " · ",
        layout: "inline",
      }),
      block({ id: "c_social", type: "social", style: defaultStyle(), networks: ["linkedin", "x", "website"] }),
    ], replyCompact),
  },
  {
    id: "rail",
    name: "Photo and brand rail",
    blurb: "Two columns with a photo and a vertical accent.",
    document: doc("starter-rail", "Photo and brand rail", [
      block({
        id: "rail_cols",
        type: "columns",
        style: defaultStyle(),
        columns: [
          [
            block({ id: "rail_photo", type: "photo", style: defaultStyle(), size: 72 }),
          ],
          [
            block({
              id: "rail_name",
              type: "text",
              style: defaultStyle({ bold: true, fontSize: 16 }),
              content: "{{display_name}}",
            }),
            block({
              id: "rail_title",
              type: "text",
              style: defaultStyle({ color: "muted" }),
              content: "{{job_title}}",
            }),
            block({
              id: "rail_contact",
              type: "contact",
              style: defaultStyle({ fontSize: 12 }),
              fields: ["email", "phone"],
              separator: " · ",
              layout: "stack",
            }),
          ],
        ],
      }),
      block({ id: "rail_div", type: "divider", style: defaultStyle({ color: "accent" }) }),
      block({ id: "rail_logo", type: "logo", style: defaultStyle(), width: 108, href: "{{website_url}}" }),
    ], replyCompact),
  },
  {
    id: "compact",
    name: "Compact reply",
    blurb: "Short layout for replies and forwards.",
    document: doc("starter-compact", "Compact reply", replyCompact, replyCompact),
  },
  {
    id: "minimal",
    name: "Minimal text",
    blurb: "No images. Works when pictures are blocked.",
    document: doc("starter-minimal", "Minimal text", [
      block({
        id: "m_name",
        type: "text",
        style: defaultStyle({ bold: true, fontSize: 15 }),
        content: "{{display_name}}",
      }),
      block({
        id: "m_title",
        type: "text",
        style: defaultStyle({ color: "muted" }),
        content: "{{job_title}} · {{department}}",
      }),
      block({
        id: "m_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12 }),
        fields: ["email", "phone"],
        separator: " | ",
        layout: "inline",
      }),
    ], replyCompact),
  },
  {
    id: "promo",
    name: "Social and banner",
    blurb: "Icons plus one call-to-action banner.",
    document: doc("starter-promo", "Social and banner", [
      block({ id: "p_logo", type: "logo", style: defaultStyle(), width: 112, href: "{{website_url}}" }),
      block({
        id: "p_name",
        type: "text",
        style: defaultStyle({ bold: true, fontSize: 15 }),
        content: "{{display_name}} · {{job_title}}",
      }),
      block({
        id: "p_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12 }),
        fields: ["email", "phone"],
        separator: " · ",
        layout: "inline",
      }),
      block({ id: "p_social", type: "social", style: defaultStyle(), networks: ["linkedin", "website"] }),
      block({
        id: "p_banner",
        type: "banner",
        style: defaultStyle(),
        label: "See this quarter's briefing",
        href: "{{website_url}}",
        imageUrl: "",
      }),
    ], replyCompact),
  },
  {
    id: "legal",
    name: "Legal heavy",
    blurb: "Full-width notice under a short identity block.",
    document: doc("starter-legal", "Legal heavy", [
      block({
        id: "l_name",
        type: "text",
        style: defaultStyle({ bold: true }),
        content: "{{display_name}} · {{company}}",
      }),
      block({
        id: "l_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12 }),
        fields: ["email", "phone"],
        separator: " · ",
        layout: "inline",
      }),
      block({ id: "l_div", type: "divider", style: defaultStyle() }),
      block({
        id: "l_legal",
        type: "legal",
        style: defaultStyle({ color: "muted", fontSize: 11 }),
        content: "{{brand_name}}: This message is confidential and intended only for the named recipient.",
      }),
    ], replyCompact),
  },
  {
    id: "executive",
    name: "Executive offices",
    blurb: "Long titles and several contact lines.",
    document: doc("starter-exec", "Executive offices", [
      block({ id: "e_logo", type: "logo", style: defaultStyle(), width: 128, href: "{{website_url}}" }),
      block({
        id: "e_name",
        type: "text",
        style: defaultStyle({ bold: true, fontSize: 17, color: "primary" }),
        content: "{{display_name}}",
      }),
      block({
        id: "e_title",
        type: "text",
        style: defaultStyle({ color: "muted" }),
        content: "{{job_title}} · {{office}}",
      }),
      block({
        id: "e_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12 }),
        fields: ["phone", "mobile", "email", "website_url"],
        separator: " · ",
        layout: "stack",
      }),
      block({ id: "e_social", type: "social", style: defaultStyle(), networks: ["linkedin"] }),
    ], replyCompact),
  },
];

export function starterById(id: string): SignatureDocument {
  const found = STARTERS.find((item) => item.id === id) ?? STARTERS[0];
  if (!found) throw new Error("No starters defined");
  return JSON.parse(JSON.stringify(found.document)) as SignatureDocument;
}

export function blankDocument(name = "Untitled signature"): SignatureDocument {
  return doc(`sig_${Date.now().toString(36)}`, name, [], replyCompact);
}
