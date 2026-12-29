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
    style: defaultStyle({ bold: true, fontSize: 13, paddingY: 1 }),
    content: "{{display_name}}",
  }),
  block({
    id: "r_title",
    type: "text",
    style: defaultStyle({ color: "muted", fontSize: 12, paddingY: 1 }),
    content: "{{job_title}} · {{company}}",
  }),
  block({
    id: "r_contact",
    type: "contact",
    style: defaultStyle({ color: "muted", fontSize: 12, paddingY: 2 }),
    fields: ["email", "phone"],
    separator: " · ",
    layout: "inline",
  }),
];

export const STARTERS: { id: string; name: string; blurb: string; document: SignatureDocument }[] = [
  {
    id: "classic",
    name: "Classic details",
    blurb: "Logo, initials, name, title, contact rows, social icons, and a banner.",
    document: doc("starter-classic", "Classic details", [
      block({ id: "c_logo", type: "logo", style: defaultStyle({ paddingY: 0 }), width: 52, href: "{{website_url}}" }),
      block({
        id: "c_cols",
        type: "columns",
        style: defaultStyle({ paddingY: 6 }),
        columns: [
          [block({ id: "c_photo", type: "photo", style: defaultStyle({ paddingY: 0 }), size: 68 })],
          [
            block({
              id: "c_name",
              type: "text",
              style: defaultStyle({ bold: true, fontSize: 18, color: "primary", paddingY: 0 }),
              content: "{{display_name}}",
            }),
            block({
              id: "c_title",
              type: "text",
              style: defaultStyle({ color: "muted", fontSize: 13, paddingY: 2 }),
              content: "{{job_title}} · {{department}}",
            }),
            block({
              id: "c_contact",
              type: "contact",
              style: defaultStyle({ fontSize: 12, paddingY: 2 }),
              fields: ["email", "phone", "mobile"],
              separator: " · ",
              layout: "stack",
            }),
          ],
        ],
      }),
      block({ id: "c_div", type: "divider", style: defaultStyle({ color: "primary", paddingY: 6 }) }),
      block({
        id: "c_social",
        type: "social",
        style: defaultStyle({ color: "primary", fontSize: 12, paddingY: 4 }),
        networks: ["linkedin", "x", "website"],
      }),
      block({
        id: "c_banner",
        type: "banner",
        style: defaultStyle({ paddingY: 6 }),
        label: "See this quarter's briefing",
        href: "{{website_url}}",
        imageUrl: "",
      }),
    ], replyCompact),
  },
  {
    id: "rail",
    name: "Photo and brand rail",
    blurb: "Initials or photo on the left, identity and contact on the right.",
    document: doc("starter-rail", "Photo and brand rail", [
      block({
        id: "rail_cols",
        type: "columns",
        style: defaultStyle({ paddingY: 0 }),
        columns: [
          [
            block({ id: "rail_photo", type: "photo", style: defaultStyle({ paddingY: 0 }), size: 76 }),
          ],
          [
            block({
              id: "rail_name",
              type: "text",
              style: defaultStyle({ bold: true, fontSize: 17, color: "primary", paddingY: 0 }),
              content: "{{display_name}}",
            }),
            block({
              id: "rail_title",
              type: "text",
              style: defaultStyle({ color: "muted", fontSize: 12, paddingY: 2 }),
              content: "{{job_title}} · {{office}}",
            }),
            block({
              id: "rail_contact",
              type: "contact",
              style: defaultStyle({ fontSize: 12, paddingY: 2 }),
              fields: ["email", "phone", "website_url"],
              separator: " · ",
              layout: "stack",
            }),
          ],
        ],
      }),
      block({ id: "rail_div", type: "divider", style: defaultStyle({ color: "accent", paddingY: 8 }) }),
      block({ id: "rail_logo", type: "logo", style: defaultStyle({ paddingY: 2 }), width: 52, href: "{{website_url}}" }),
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
      block({
        id: "m_name",
        type: "text",
        style: defaultStyle({ bold: true, fontSize: 16, paddingY: 1 }),
        content: "{{display_name}}",
      }),
      block({
        id: "m_title",
        type: "text",
        style: defaultStyle({ color: "muted", fontSize: 13, paddingY: 1 }),
        content: "{{job_title}} · {{department}}",
      }),
      block({ id: "m_div", type: "divider", style: defaultStyle({ color: "muted", paddingY: 6 }) }),
      block({
        id: "m_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12, paddingY: 2 }),
        fields: ["email", "phone", "website_url"],
        separator: " · ",
        layout: "stack",
      }),
    ], replyCompact),
  },
  {
    id: "promo",
    name: "Social and banner",
    blurb: "Identity, social links, and one call-to-action.",
    document: doc("starter-promo", "Social and banner", [
      block({ id: "p_logo", type: "logo", style: defaultStyle({ paddingY: 0 }), width: 52, href: "{{website_url}}" }),
      block({
        id: "p_name",
        type: "text",
        style: defaultStyle({ bold: true, fontSize: 16, color: "primary", paddingY: 4 }),
        content: "{{display_name}}",
      }),
      block({
        id: "p_title",
        type: "text",
        style: defaultStyle({ color: "muted", fontSize: 12, paddingY: 1 }),
        content: "{{job_title}} · {{company}}",
      }),
      block({
        id: "p_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12, paddingY: 3 }),
        fields: ["email", "phone"],
        separator: " · ",
        layout: "inline",
      }),
      block({
        id: "p_social",
        type: "social",
        style: defaultStyle({ color: "primary", fontSize: 12, paddingY: 4 }),
        networks: ["linkedin", "website"],
      }),
      block({ id: "p_space", type: "spacer", style: defaultStyle({ paddingY: 0 }), height: 8 }),
      block({
        id: "p_banner",
        type: "banner",
        style: defaultStyle({ paddingY: 2 }),
        label: "See this quarter's briefing",
        href: "{{website_url}}",
        imageUrl: "",
      }),
    ], replyCompact),
  },
  {
    id: "legal",
    name: "Legal notice",
    blurb: "Short identity block above a full-width confidentiality notice.",
    document: doc("starter-legal", "Legal notice", [
      block({
        id: "l_name",
        type: "text",
        style: defaultStyle({ bold: true, fontSize: 15, color: "primary", paddingY: 1 }),
        content: "{{display_name}}",
      }),
      block({
        id: "l_title",
        type: "text",
        style: defaultStyle({ color: "muted", fontSize: 12, paddingY: 1 }),
        content: "{{job_title}} · {{company}}",
      }),
      block({
        id: "l_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12, paddingY: 3 }),
        fields: ["email", "phone"],
        separator: " · ",
        layout: "inline",
      }),
      block({ id: "l_div", type: "divider", style: defaultStyle({ color: "primary", paddingY: 8 }) }),
      block({
        id: "l_legal",
        type: "legal",
        style: defaultStyle({ color: "muted", fontSize: 11, paddingY: 2 }),
        content: "{{brand_name}}: This message is confidential and intended only for the named recipient.",
      }),
    ], replyCompact),
  },
  {
    id: "executive",
    name: "Executive offices",
    blurb: "Title, office, and several contact lines for leadership mail.",
    document: doc("starter-exec", "Executive offices", [
      block({ id: "e_logo", type: "logo", style: defaultStyle({ paddingY: 0 }), width: 52, href: "{{website_url}}" }),
      block({
        id: "e_name",
        type: "text",
        style: defaultStyle({ bold: true, fontSize: 18, color: "primary", paddingY: 6 }),
        content: "{{display_name}}",
      }),
      block({
        id: "e_title",
        type: "text",
        style: defaultStyle({ fontSize: 13, paddingY: 1 }),
        content: "{{job_title}}",
      }),
      block({
        id: "e_office",
        type: "text",
        style: defaultStyle({ color: "muted", fontSize: 12, paddingY: 1 }),
        content: "{{office}} · {{company}}",
      }),
      block({ id: "e_div", type: "divider", style: defaultStyle({ color: "accent", paddingY: 8 }) }),
      block({
        id: "e_contact",
        type: "contact",
        style: defaultStyle({ fontSize: 12, paddingY: 2 }),
        fields: ["phone", "mobile", "email", "website_url"],
        separator: " · ",
        layout: "stack",
      }),
      block({
        id: "e_social",
        type: "social",
        style: defaultStyle({ color: "primary", fontSize: 12, paddingY: 6 }),
        networks: ["linkedin"],
      }),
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
