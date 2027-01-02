import { defaultDarkModeColors } from "./darkMode.ts";
import { newId } from "./ids.ts";
import { createColumn, createRow, rowFromBlocks } from "./layout.ts";
import { createBlock } from "./ops.ts";
import { createSocialItem } from "./social.ts";
import { defaultStyle } from "./style.ts";
import { SAMPLE_BRAND, SAMPLE_PERSON } from "./tokens.ts";
import {
  DEFAULT_SIGNATURE_WIDTH,
  SCHEMA_VERSION,
  type Block,
  type BrandKit,
  type LayoutColumn,
  type LayoutRow,
  type Person,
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
  return { ...block, id, fields, layout, icons: true, style: defaultStyle({ fontSize: 12, color: "muted" }), ...extra };
}

function logo(id: string, width = 52, src = ""): Block {
  const block = createBlock("logo");
  if (block.type !== "logo") return block;
  return {
    ...block,
    id,
    width,
    alt: "Company logo",
    source: src ? "custom" : "brand",
    src,
  };
}

function photo(id: string, size: number, radius = 0, src = ""): Block {
  const block = createBlock("photo");
  if (block.type !== "photo") return block;
  return {
    ...block,
    id,
    size,
    radius,
    alt: "Headshot",
    source: src ? "custom" : "person",
    src,
  };
}

function divider(id: string, color: "primary" | "accent" | "muted" | `#${string}` = "primary", widthPercent = 100): Block {
  const block = createBlock("divider");
  if (block.type !== "divider") return block;
  return { ...block, id, widthPercent, style: defaultStyle({ color, paddingY: 8 }) };
}

function social(
  id: string,
  networks: SocialNetwork[],
  iconStyle: "brand" | "mono" | "badge-circle" | "badge-square" = "brand",
): Block {
  const block = createBlock("social");
  if (block.type !== "social") return block;
  return { ...block, id, iconStyle, networks: networks.map((network) => createSocialItem(network)) };
}

function banner(
  id: string,
  label: string,
  mode: "button" | "image" = "button",
  extra: Partial<Extract<Block, { type: "banner" }>> = {},
): Block {
  const block = createBlock("banner");
  if (block.type !== "banner") return block;
  return { ...block, id, mode, label, href: "{{website_url}}", ...extra };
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

function split(
  left: Block[],
  right: Block[],
  widths: [number, number] = [40, 60],
  gap = 16,
  valign: "top" | "middle" | "bottom" = "top",
): LayoutRow {
  const columns = [createColumn(left, widths[0]), createColumn(right, widths[1])].map((column) => ({ ...column, valign }));
  return { ...createRow(columns, valign), gap };
}

function cols(
  columns: { blocks: Block[]; width: number; borderColor?: string; borderWidth?: number; background?: string }[],
  gap = 14,
  valign: "top" | "middle" | "bottom" = "top",
): LayoutRow {
  const built: LayoutColumn[] = columns.map((column) => ({
    ...createColumn(column.blocks, column.width),
    borderColor: column.borderColor ?? "",
    borderWidth: column.borderWidth ?? 0,
    background: column.background ?? "",
    valign,
  }));
  return { ...createRow(built, valign), gap };
}

function doc(id: string, name: string, newMessage: LayoutRow[], reply: LayoutRow[]): SignatureDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    name,
    brandKitId: "brightharbor",
    width: DEFAULT_SIGNATURE_WIDTH,
    darkMode: defaultDarkModeColors(),
    newMessage,
    reply,
    updatedAt: "2026-12-29T00:00:00.000Z",
  };
}

function brand( partial: Partial<BrandKit> & Pick<BrandKit, "id" | "name" | "company" | "primary" | "accent" | "logoUrl">): BrandKit {
  return {
    ...SAMPLE_BRAND,
    ink: "#1A1D1C",
    muted: "#5C6561",
    fontStack: "Arial, Helvetica, sans-serif",
    bannerUrl: SAMPLE_BRAND.bannerUrl,
    websiteUrl: "https://example.com",
    disclaimer: "This message is intended only for the named recipient.",
    logoDarkOnTransparent: false,
    ...partial,
  };
}

function person(partial: Partial<Person> & Pick<Person, "id" | "display_name" | "first_name" | "last_name" | "job_title" | "photo_url">): Person {
  return {
    ...SAMPLE_PERSON,
    department: "",
    office: "",
    website_url: "",
    ...partial,
  };
}

const replyCompact: LayoutRow[] = [
  stack([
    text("r_name", "{{display_name}}", { bold: true, fontSize: 14, color: "ink", paddingY: 1 }),
    text("r_title", "{{job_title}}  ·  {{company}}", { color: "muted", fontSize: 12, paddingY: 1 }),
    contact("r_contact", ["email", "phone"], "inline"),
  ]),
];

export type StarterCategory = "photo" | "brand" | "campaign" | "industry" | "compact";

export type StarterLayout = {
  id: string;
  name: string;
  blurb: string;
  category: StarterCategory;
  document: SignatureDocument;
  previewBrand?: BrandKit;
  previewPerson?: Person;
};

export const STARTERS: StarterLayout[] = [
  {
    id: "blank",
    name: "Blank",
    blurb: "One empty row. Drag blocks onto the canvas.",
    category: "compact",
    document: doc("starter-blank", "Blank", [createRow([createColumn([], 100)])], [createRow([createColumn([], 100)])]),
  },
  {
    id: "classic",
    name: "Photo-left classic",
    blurb: "Portrait beside identity, social icons, and a campaign banner.",
    category: "photo",
    previewBrand: brand({
      id: "brightharbor",
      name: "Bright Harbor",
      company: "Bright Harbor Co",
      primary: "#0B3D2E",
      accent: "#C45C26",
      logoUrl: "./assets/logo.svg",
      bannerUrl: "./assets/banners/office.jpg",
      websiteUrl: "https://brightharbor.example",
      logoDarkOnTransparent: true,
    }),
    previewPerson: person({
      id: "nia-voss",
      display_name: "Nia Voss",
      first_name: "Nia",
      last_name: "Voss",
      job_title: "VP Engineering",
      photo_url: "./assets/people/nia-voss.jpg",
      department: "Engineering",
      office: "Millbrook",
      company: "Bright Harbor Co",
      email: "nia.voss@brightharbor.example",
      phone: "+1 555 0100",
      mobile: "+1 555 0101",
    }),
    document: doc("starter-classic", "Photo-left classic", [
      stack([logo("c_logo")]),
      split(
        [photo("c_photo", 88, 44)],
        [
          text("c_name", "{{display_name}}", { bold: true, fontSize: 22, color: "primary", paddingY: 0, letterSpacing: -0.3 }),
          text("c_title", "{{job_title}}  ·  {{department}}", { color: "muted", fontSize: 13, paddingY: 3 }),
          contact("c_contact", ["email", "phone", "mobile"], "stack", { icons: true }),
        ],
        [17, 83],
        16,
        "middle",
      ),
      stack([
        divider("c_div", "primary"),
        social("c_social", ["linkedin", "x", "website"], "brand"),
        banner("c_banner", "See this quarter's briefing", "button", {
          background: "primary",
          color: "#F4F7F5",
          padX: 14,
          padY: 9,
        }),
      ]),
    ], replyCompact),
  },
  {
    id: "logo-left",
    name: "Logo-left corporate",
    blurb: "Navy rail, gold rule, and a compact identity stack.",
    category: "brand",
    previewBrand: brand({
      id: "northline",
      name: "Northline",
      company: "Northline Partners",
      primary: "#1B2A4A",
      accent: "#C4A46A",
      logoUrl: "./assets/logos/northline.svg",
      websiteUrl: "https://northline.example",
      fontStack: "Arial, Helvetica, sans-serif",
    }),
    previewPerson: person({
      id: "mei-chen",
      display_name: "Mei Chen",
      first_name: "Mei",
      last_name: "Chen",
      job_title: "Managing Director",
      photo_url: "./assets/people/mei-chen.jpg",
      email: "mei.chen@northline.example",
      phone: "+44 20 7946 0100",
      mobile: "+44 7700 900100",
      company: "Northline Partners",
      office: "London",
    }),
    document: doc("starter-logo-left", "Logo-left corporate", [
      cols(
        [
          {
            blocks: [
              logo("ll_logo", 72, "./assets/logos/northline.svg"),
              spacer("ll_sp", 10),
              social("ll_social", ["linkedin", "website"], "mono"),
            ],
            width: 26,
          },
          { blocks: [spacer("ll_rule", 8)], width: 2, background: "#C4A46A" },
          {
            blocks: [
              text("ll_kicker", "NORTHLINE PARTNERS", {
                fontSize: 10,
                color: "#C4A46A",
                letterSpacing: 1.8,
                bold: true,
                paddingY: 0,
              }),
              text("ll_name", "{{display_name}}", { bold: true, fontSize: 20, color: "#1B2A4A", paddingY: 2 }),
              text("ll_title", "{{job_title}}", { fontSize: 13, color: "#3D4A63", paddingY: 1 }),
              text("ll_dept", "{{office}}", { fontSize: 12, color: "#6B7384", paddingY: 1 }),
              spacer("ll_gap", 6),
              contact("ll_contact", ["email", "phone", "website_url"], "stack", {
                labelStyle: "short",
                style: defaultStyle({ fontSize: 12, color: "#3D4A63" }),
              }),
            ],
            width: 72,
          },
        ],
        16,
      ),
    ], replyCompact),
  },
  {
    id: "centered",
    name: "Centered minimalist",
    blurb: "A quiet centered wordmark, hairline rule, and tracked type.",
    category: "brand",
    previewBrand: brand({
      id: "vale",
      name: "Vale",
      company: "Vale Studio",
      primary: "#1A1A1A",
      accent: "#8A8175",
      logoUrl: "./assets/logos/vale.svg",
      websiteUrl: "https://vale.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "amelia-hart",
      display_name: "Amelia Hart",
      first_name: "Amelia",
      last_name: "Hart",
      job_title: "Creative Director",
      photo_url: "./assets/people/amelia-hart.jpg",
      email: "amelia.hart@vale.example",
      phone: "+1 555 0120",
      mobile: "+1 555 0121",
      company: "Vale Studio",
    }),
    document: doc("starter-centered", "Centered minimalist", [
      stack([
        { ...logo("ce_logo", 48, "./assets/logos/vale.svg"), style: defaultStyle({ align: "center" }) },
        spacer("ce_sp", 8),
        text("ce_name", "{{display_name}}", {
          font: "georgia",
          bold: true,
          fontSize: 22,
          align: "center",
          letterSpacing: 1.4,
          color: "#1A1A1A",
          paddingY: 2,
        }),
        text("ce_title", "{{job_title}}", {
          fontSize: 11,
          color: "#8A8175",
          align: "center",
          letterSpacing: 1.6,
          paddingY: 2,
        }),
        { ...divider("ce_div", "#1A1A1A", 28), style: defaultStyle({ color: "#1A1A1A", paddingY: 8, align: "center" }) },
        {
          ...contact("ce_contact", ["email", "phone", "website_url"], "inline"),
          style: defaultStyle({ fontSize: 12, color: "#5C564E", align: "center" }),
        },
        { ...social("ce_social", ["linkedin", "website"], "mono"), style: defaultStyle({ align: "center" }) },
      ]),
    ], replyCompact),
  },
  {
    id: "split-divider",
    name: "Two-column divider",
    blurb: "Forest identity on the left, contact on the right, gold rule between.",
    category: "brand",
    previewBrand: brand({
      id: "meridian",
      name: "Meridian",
      company: "Meridian Advisory",
      primary: "#1F4D3A",
      accent: "#C6A15B",
      logoUrl: "./assets/logos/meridian.svg",
      websiteUrl: "https://meridian.example",
    }),
    previewPerson: person({
      id: "jordan-hale",
      display_name: "Jordan Hale",
      first_name: "Jordan",
      last_name: "Hale",
      job_title: "Partner",
      photo_url: "./assets/people/jordan-hale.jpg",
      email: "jordan.hale@meridian.example",
      phone: "+44 131 496 0100",
      mobile: "+44 7700 900200",
      company: "Meridian Advisory",
      office: "Edinburgh",
    }),
    document: doc("starter-split", "Two-column divider", [
      stack([logo("sd_logo", 44, "./assets/logos/meridian.svg")]),
      cols(
        [
          {
            blocks: [
              text("sd_name", "{{display_name}}", { bold: true, fontSize: 20, color: "#1F4D3A", paddingY: 0 }),
              text("sd_title", "{{job_title}}", { fontSize: 13, color: "#3E5A4C", paddingY: 2 }),
              text("sd_office", "{{office}}", { fontSize: 12, color: "#6A7A72", paddingY: 1 }),
            ],
            width: 46,
          },
          { blocks: [spacer("sd_rule", 8)], width: 2, background: "#C6A15B" },
          {
            blocks: [
              contact("sd_contact", ["email", "phone", "mobile", "website_url"], "stack", {
                labelStyle: "full",
                style: defaultStyle({ fontSize: 12, color: "#2C3B34" }),
              }),
              spacer("sd_sp", 8),
              social("sd_social", ["linkedin", "x"], "badge-circle"),
            ],
            width: 52,
          },
        ],
        12,
      ),
    ], replyCompact),
  },
  {
    id: "promo",
    name: "Banner-forward marketing",
    blurb: "Full-width architecture photograph, then identity and a short CTA.",
    category: "campaign",
    previewBrand: brand({
      id: "fieldnote",
      name: "Fieldnote",
      company: "Fieldnote",
      primary: "#0E6B6B",
      accent: "#F0B429",
      logoUrl: "./assets/logos/fieldnote.svg",
      bannerUrl: "./assets/banners/architecture.jpg",
      websiteUrl: "https://fieldnote.example",
    }),
    previewPerson: person({
      id: "rio-santos",
      display_name: "Rio Santos",
      first_name: "Rio",
      last_name: "Santos",
      job_title: "Head of Growth",
      photo_url: "./assets/people/rio-santos.jpg",
      email: "rio.santos@fieldnote.example",
      phone: "+1 555 0130",
      mobile: "+1 555 0131",
      company: "Fieldnote",
    }),
    document: doc("starter-promo", "Banner-forward marketing", [
      stack([
        banner("p_hero", "Fieldnote journal", "image", { imageUrl: "./assets/banners/architecture.jpg" }),
      ]),
      split(
        [logo("p_logo", 48, "./assets/logos/fieldnote.svg")],
        [
          text("p_name", "{{display_name}}", { bold: true, fontSize: 20, color: "#0E6B6B", paddingY: 2 }),
          text("p_title", "{{job_title}}  ·  {{company}}", { color: "#4E6A6A", fontSize: 13, paddingY: 1 }),
          contact("p_contact", ["email", "phone"], "inline", {
            style: defaultStyle({ fontSize: 12, color: "#355555" }),
          }),
        ],
        [22, 78],
        14,
      ),
      stack([
        social("p_social", ["linkedin", "instagram", "website"], "badge-square"),
        banner("p_banner", "Book a 20-minute briefing", "button", {
          background: "#0E6B6B",
          color: "#F4FFFE",
          padX: 14,
          padY: 9,
        }),
      ]),
    ], replyCompact),
  },
  {
    id: "compact",
    name: "Compact reply",
    blurb: "A short identity line for replies and forwards.",
    category: "compact",
    previewBrand: brand({
      id: "sable",
      name: "Sable",
      company: "Sable Office",
      primary: "#111111",
      accent: "#C45C26",
      logoUrl: "./assets/logos/sable.svg",
      websiteUrl: "https://sable.example",
    }),
    previewPerson: person({
      id: "mina-park",
      display_name: "Mina Park",
      first_name: "Mina",
      last_name: "Park",
      job_title: "Operations Lead",
      photo_url: "./assets/people/mina-park.jpg",
      email: "mina.park@sable.example",
      phone: "+1 555 0140",
      mobile: "+1 555 0141",
      company: "Sable Office",
      office: "Chicago",
    }),
    document: doc("starter-compact", "Compact reply", [
      split(
        [logo("cp_logo", 36, "./assets/logos/sable.svg")],
        [
          text("cp_name", "{{display_name}}", { bold: true, fontSize: 15, color: "#111111", paddingY: 0 }),
          text("cp_title", "{{job_title}}", { fontSize: 12, color: "#5C5C5C", paddingY: 1 }),
          contact("cp_contact", ["email", "phone"], "inline", {
            style: defaultStyle({ fontSize: 12, color: "#3A3A3A" }),
          }),
        ],
        [16, 84],
        12,
      ),
    ], replyCompact),
  },
  {
    id: "legal",
    name: "Legal and finance formal",
    blurb: "Burgundy serif identity, conservative contact, and a confidentiality notice.",
    category: "industry",
    previewBrand: brand({
      id: "hale-brennan",
      name: "Hale Brennan",
      company: "Hale Brennan LLP",
      primary: "#6B2D3C",
      accent: "#6B2D3C",
      logoUrl: "./assets/logos/hale-brennan.svg",
      websiteUrl: "https://halebrennan.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "claire-brennan",
      display_name: "Claire Brennan",
      first_name: "Claire",
      last_name: "Brennan",
      job_title: "Counsel",
      photo_url: "./assets/people/claire-brennan.jpg",
      email: "claire.brennan@halebrennan.example",
      phone: "+1 555 0150",
      mobile: "+1 555 0151",
      company: "Hale Brennan LLP",
    }),
    document: doc("starter-legal", "Legal and finance formal", [
      stack([
        logo("l_logo", 40, "./assets/logos/hale-brennan.svg"),
        spacer("l_sp0", 8),
        text("l_firm", "HALE BRENNAN LLP", {
          font: "georgia",
          fontSize: 11,
          color: "#6B2D3C",
          letterSpacing: 1.8,
          paddingY: 1,
        }),
        text("l_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 22, color: "#2A1A1E", paddingY: 3 }),
        text("l_title", "{{job_title}}", { font: "georgia", fontSize: 13, color: "#6A555A", paddingY: 1 }),
        { ...divider("l_div", "#6B2D3C", 36), style: defaultStyle({ color: "#6B2D3C", paddingY: 8, align: "left" }) },
        contact("l_contact", ["email", "phone"], "stack", {
          labelStyle: "full",
          style: defaultStyle({ font: "georgia", fontSize: 12, color: "#3F3034" }),
        }),
        spacer("l_sp", 8),
        legal(
          "l_legal",
          "Hale Brennan LLP: This message is confidential and intended only for the named recipient. If you received it in error, please notify the sender and delete it.",
          { font: "georgia", fontSize: 10, color: "#7A686C" },
        ),
      ]),
    ], replyCompact),
  },
  {
    id: "agency",
    name: "Creative agency",
    blurb: "Oversized name, coral mark, and a studio contact strip.",
    category: "brand",
    previewBrand: brand({
      id: "kite-ember",
      name: "Kite and Ember",
      company: "Kite & Ember",
      primary: "#141414",
      accent: "#FF4D3A",
      logoUrl: "./assets/logos/kite-ember.svg",
      websiteUrl: "https://kiteember.example",
    }),
    previewPerson: person({
      id: "lena-ortiz",
      display_name: "Lena Ortiz",
      first_name: "Lena",
      last_name: "Ortiz",
      job_title: "Design Lead",
      photo_url: "./assets/people/lena-ortiz.jpg",
      email: "lena.ortiz@kiteember.example",
      phone: "+1 555 0160",
      mobile: "+1 555 0161",
      company: "Kite & Ember",
      department: "Studio",
    }),
    document: doc("starter-agency", "Creative agency", [
      split(
        [logo("a_logo", 52, "./assets/logos/kite-ember.svg")],
        [
          text("a_kicker", "KITE & EMBER  ·  STUDIO", {
            fontSize: 10,
            color: "#FF4D3A",
            letterSpacing: 1.8,
            bold: true,
            paddingY: 0,
          }),
          text("a_name", "{{display_name}}", { bold: true, fontSize: 26, color: "#141414", letterSpacing: -0.6, paddingY: 2 }),
          text("a_title", "{{job_title}}", { fontSize: 13, color: "#5A5A5A", paddingY: 1 }),
        ],
        [20, 80],
        14,
      ),
      stack([divider("a_div", "#FF4D3A", 36)]),
      split(
        [
          contact("a_contact", ["email", "phone", "website_url"], "stack", {
            style: defaultStyle({ fontSize: 12, color: "#2A2A2A" }),
          }),
        ],
        [{ ...social("a_social", ["instagram", "linkedin", "website"], "badge-square"), style: defaultStyle({ align: "right" }) }],
        [58, 42],
        12,
      ),
      stack([
        banner("a_banner", "View the latest work", "button", {
          background: "#141414",
          color: "#FFFFFF",
          padX: 14,
          padY: 9,
        }),
      ]),
    ], replyCompact),
  },
  {
    id: "realty",
    name: "Real estate listing",
    blurb: "Headshot, residence photograph, licence line, and a listing call to action.",
    category: "industry",
    previewBrand: brand({
      id: "harbor-pine",
      name: "Harbor and Pine",
      company: "Harbor & Pine",
      primary: "#3F3428",
      accent: "#C4A574",
      logoUrl: "./assets/logos/harbor-pine.svg",
      bannerUrl: "./assets/banners/residence.jpg",
      websiteUrl: "https://harborpine.example",
    }),
    previewPerson: person({
      id: "owen-park",
      display_name: "Owen Park",
      first_name: "Owen",
      last_name: "Park",
      job_title: "Estate Agent",
      photo_url: "./assets/people/owen-park.jpg",
      email: "owen.park@harborpine.example",
      phone: "+44 1225 496 0100",
      company: "Harbor & Pine",
      office: "Bath",
      mobile: "+44 7700 900300",
    }),
    document: doc("starter-realty", "Real estate listing", [
      stack([banner("re_hero", "This week's residences", "image", { imageUrl: "./assets/banners/residence.jpg" })]),
      split(
        [photo("re_photo", 92, 46, "./assets/people/owen-park.jpg")],
        [
          logo("re_logo", 36, "./assets/logos/harbor-pine.svg"),
          text("re_name", "{{display_name}}", { bold: true, fontSize: 20, color: "#3F3428", paddingY: 2 }),
          text("re_title", "{{job_title}}  ·  {{company}}", { fontSize: 12, color: "#6E6256", paddingY: 1 }),
          text("re_office", "{{office}} office", { fontSize: 12, color: "#3F3428", paddingY: 1 }),
          contact("re_contact", ["mobile", "email", "website_url"], "stack", {
            icons: true,
            labelStyle: "none",
            style: defaultStyle({ fontSize: 12, color: "#4A4036" }),
          }),
        ],
        [18, 82],
        16,
        "middle",
      ),
      stack([
        divider("re_div", "#C4A574"),
        banner("re_banner", "See this week's listings", "button", {
          background: "#3F3428",
          color: "#F7F1E6",
          padX: 14,
          padY: 9,
        }),
        social("re_social", ["facebook", "instagram", "linkedin"], "mono"),
      ]),
    ], replyCompact),
  },
  {
    id: "clinic",
    name: "Healthcare practice",
    blurb: "Calm teal identity, clinic photograph, appointment CTA, and a privacy line.",
    category: "industry",
    previewBrand: brand({
      id: "willow",
      name: "Willow",
      company: "Willow Practice",
      primary: "#2A6F7F",
      accent: "#7BA7A0",
      logoUrl: "./assets/logos/willow.svg",
      bannerUrl: "./assets/banners/clinic.jpg",
      websiteUrl: "https://willow.example",
    }),
    previewPerson: person({
      id: "priya-shah",
      display_name: "Priya Shah",
      first_name: "Priya",
      last_name: "Shah",
      job_title: "Clinic Director",
      photo_url: "./assets/people/priya-shah.jpg",
      email: "priya.shah@willow.example",
      phone: "+1 555 0170",
      mobile: "+1 555 0171",
      company: "Willow Practice",
      department: "Primary care",
    }),
    document: doc("starter-clinic", "Healthcare practice", [
      stack([banner("cl_hero", "Willow Practice", "image", { imageUrl: "./assets/banners/clinic.jpg" })]),
      cols(
        [
          { blocks: [photo("cl_photo", 84, 42, "./assets/people/priya-shah.jpg")], width: 16 },
          {
            blocks: [
              logo("cl_logo", 36, "./assets/logos/willow.svg"),
              text("cl_name", "{{display_name}}", { bold: true, fontSize: 20, color: "#2A6F7F", paddingY: 2 }),
              text("cl_title", "{{job_title}}  ·  {{department}}", { fontSize: 12, color: "#5A7578", paddingY: 1 }),
              contact("cl_contact", ["phone", "email", "website_url"], "stack", {
                icons: true,
                style: defaultStyle({ fontSize: 12, color: "#34555A" }),
              }),
            ],
            width: 84,
          },
        ],
        16,
        "middle",
      ),
      stack([
        banner("cl_banner", "Book an appointment", "button", {
          background: "#2A6F7F",
          color: "#F4FBFC",
          padX: 14,
          padY: 9,
        }),
        legal("cl_legal", "Please do not send medical details by email. Call the practice for urgent matters.", {
          color: "#5A7578",
        }),
      ]),
    ], replyCompact),
  },
  {
    id: "field",
    name: "Construction and field",
    blurb: "High-contrast identity, site photograph, and a quote request banner.",
    category: "industry",
    previewBrand: brand({
      id: "ridgeway",
      name: "Ridgeway",
      company: "Ridgeway Build",
      primary: "#1F2933",
      accent: "#E85D04",
      logoUrl: "./assets/logos/ridgeway.svg",
      bannerUrl: "./assets/banners/construction.jpg",
      websiteUrl: "https://ridgeway.example",
    }),
    previewPerson: person({
      id: "marc-dale",
      display_name: "Marc Dale",
      first_name: "Marc",
      last_name: "Dale",
      job_title: "Site Manager",
      photo_url: "./assets/people/marc-dale.jpg",
      email: "marc.dale@ridgeway.example",
      phone: "+44 113 496 0100",
      company: "Ridgeway Build",
      office: "Leeds",
      mobile: "+44 7700 900400",
    }),
    document: doc("starter-field", "Construction and field", [
      stack([banner("f_hero", "Ridgeway sites", "image", { imageUrl: "./assets/banners/construction.jpg" })]),
      {
        ...cols(
          [
            { blocks: [logo("f_logo", 48, "./assets/logos/ridgeway.svg")], width: 18 },
            {
              blocks: [
                text("f_company", "RIDGEWAY BUILD", {
                  bold: true,
                  fontSize: 11,
                  color: "#E85D04",
                  letterSpacing: 1.6,
                  paddingY: 0,
                }),
                text("f_name", "{{display_name}}", { bold: true, fontSize: 22, color: "#1F2933", paddingY: 2 }),
                text("f_title", "{{job_title}}  ·  {{office}}", { fontSize: 13, color: "#5B6570", paddingY: 1 }),
              ],
              width: 82,
            },
          ],
          12,
        ),
        background: "#F4F1EC",
        spacing: { padding: 10, margin: 0 },
      },
      stack([
        contact("f_contact", ["mobile", "phone", "email"], "stack", {
          icons: true,
          style: defaultStyle({ fontSize: 12, color: "#1F2933" }),
        }),
        banner("f_banner", "Request a site visit", "button", {
          background: "#E85D04",
          color: "#FFF8F2",
          padX: 14,
          padY: 9,
        }),
        social("f_social", ["linkedin", "website"], "mono"),
      ]),
    ], replyCompact),
  },
  {
    id: "executive",
    name: "Executive",
    blurb: "Ivory field, serif name, office line, and a single network.",
    category: "brand",
    previewBrand: brand({
      id: "alder",
      name: "Alder",
      company: "Alder Group",
      primary: "#1B3A4B",
      accent: "#8C6A4F",
      logoUrl: "./assets/logos/alder.svg",
      websiteUrl: "https://alder.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "helen-cho",
      display_name: "Helen Cho",
      first_name: "Helen",
      last_name: "Cho",
      job_title: "Chief Operating Officer",
      photo_url: "./assets/people/helen-cho.jpg",
      email: "helen.cho@alder.example",
      phone: "+65 6555 0100",
      mobile: "+65 8555 0101",
      company: "Alder Group",
      office: "Singapore",
    }),
    document: doc("starter-exec", "Executive", [
      {
        ...stack([
          logo("e_logo", 52, "./assets/logos/alder.svg"),
          spacer("e_sp", 10),
          text("e_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 24, color: "#1B3A4B", paddingY: 4 }),
          text("e_title", "{{job_title}}", { fontSize: 13, color: "#3E5360", paddingY: 1 }),
          text("e_office", "{{office}}   ·   Alder Group", { color: "#6A7A82", fontSize: 12, paddingY: 1 }),
          divider("e_div", "#8C6A4F", 24),
          contact("e_contact", ["phone", "mobile", "email", "website_url"], "stack", {
            labelStyle: "full",
            style: defaultStyle({ fontSize: 12, color: "#2C3E48" }),
          }),
          social("e_social", ["linkedin"], "mono"),
        ]),
        background: "#F6F1E8",
        spacing: { padding: 14, margin: 0 },
      },
    ], replyCompact),
  },
  {
    id: "rail",
    name: "Photo and brand rail",
    blurb: "Photo on the left, identity and contact on the right, mark underneath.",
    category: "photo",
    previewBrand: brand({
      id: "lumen",
      name: "Lumen",
      company: "Lumen Works",
      primary: "#243056",
      accent: "#F2C14E",
      logoUrl: "./assets/logos/lumen.svg",
      websiteUrl: "https://lumen.example",
    }),
    previewPerson: person({
      id: "hana-cole",
      display_name: "Hana Cole",
      first_name: "Hana",
      last_name: "Cole",
      job_title: "Product Designer",
      photo_url: "./assets/people/hana-cole.jpg",
      email: "hana.cole@lumen.example",
      phone: "+1 555 0180",
      mobile: "+1 555 0181",
      company: "Lumen Works",
      office: "Portland",
    }),
    document: doc("starter-rail", "Photo and brand rail", [
      split(
        [photo("rail_photo", 76, 38)],
        [
          text("rail_name", "{{display_name}}", { bold: true, fontSize: 20, color: "#243056", paddingY: 0 }),
          text("rail_title", "{{job_title}}  ·  {{office}}", { color: "#5C6784", fontSize: 13, paddingY: 2 }),
          contact("rail_contact", ["email", "phone", "website_url"], "stack", {
            labelStyle: "short",
            style: defaultStyle({ fontSize: 12, color: "#2E3854" }),
          }),
        ],
        [15, 85],
        16,
        "middle",
      ),
      stack([divider("rail_div", "#F2C14E"), logo("rail_logo", 44, "./assets/logos/lumen.svg")]),
    ], replyCompact),
  },
  {
    id: "minimal",
    name: "Minimal text",
    blurb: "No images. Readable when a client blocks pictures.",
    category: "compact",
    previewBrand: brand({
      id: "inkwell",
      name: "Inkwell",
      company: "Inkwell",
      primary: "#222222",
      accent: "#222222",
      logoUrl: "",
      websiteUrl: "https://inkwell.example",
    }),
    previewPerson: person({
      id: "avery-quinn",
      display_name: "Avery Quinn",
      first_name: "Avery",
      last_name: "Quinn",
      job_title: "Editor",
      photo_url: "",
      email: "avery.quinn@inkwell.example",
      phone: "+1 555 0190",
      mobile: "+1 555 0191",
      company: "Inkwell",
      department: "Editorial",
    }),
    document: doc("starter-minimal", "Minimal text", [
      stack([
        text("m_name", "{{display_name}}", { bold: true, fontSize: 18, color: "ink", paddingY: 1 }),
        text("m_title", "{{job_title}}  ·  {{department}}", { color: "muted", fontSize: 13, paddingY: 2 }),
        divider("m_div", "muted"),
        contact("m_contact", ["email", "phone", "website_url"], "stack", { icons: false }),
      ]),
    ], replyCompact),
  },
];

export function starterById(id: string): SignatureDocument {
  const found = STARTERS.find((item) => item.id === id) ?? STARTERS.find((item) => item.id === "classic") ?? STARTERS[0];
  if (!found) throw new Error("No starters defined");
  return JSON.parse(JSON.stringify(found.document)) as SignatureDocument;
}

export function starterPreview(id: string): { brand: BrandKit; person: Person } {
  const found = STARTERS.find((item) => item.id === id);
  return {
    brand: found?.previewBrand ?? SAMPLE_BRAND,
    person: found?.previewPerson ?? SAMPLE_PERSON,
  };
}

export function blankDocument(name = "Untitled signature"): SignatureDocument {
  const blank = STARTERS.find((item) => item.id === "blank");
  if (!blank) throw new Error("Blank starter is missing");
  const document = JSON.parse(JSON.stringify(blank.document)) as SignatureDocument;
  return { ...document, id: `sig_${Date.now().toString(36)}`, name };
}
