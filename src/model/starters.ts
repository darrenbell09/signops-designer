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
  return { ...block, id, fields, layout, icons: true, style: defaultStyle({ fontSize: 12, color: "#3E4A45" }), ...extra };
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
  return { ...block, id, widthPercent, thickness: 3, style: defaultStyle({ color, paddingY: 8 }) };
}

function social(
  id: string,
  networks: SocialNetwork[],
  iconStyle: "brand" | "mono" | "badge-circle" | "badge-square" = "badge-square",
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

function rule(color: string): { blocks: Block[]; width: number; background: string } {
  return { blocks: [spacer(`rule_${color.slice(1)}`, 4)], width: 2, background: color };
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

function brand(partial: Partial<BrandKit> & Pick<BrandKit, "id" | "name" | "company" | "primary" | "accent" | "logoUrl">): BrandKit {
  return {
    ...SAMPLE_BRAND,
    ink: "#17191C",
    muted: "#5C606A",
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

const NETWORKS: SocialNetwork[] = ["linkedin", "x", "website"];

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
    name: "Portrait and campaign",
    blurb: "Rounded portrait, serif name, amber rule, and a sailing banner.",
    category: "photo",
    previewBrand: brand({
      id: "brightharbor",
      name: "Bright Harbor",
      company: "Bright Harbor",
      primary: "#0C3F4A",
      accent: "#F0A860",
      logoUrl: "./assets/logos/bright-harbor.svg",
      bannerUrl: "./assets/banners/bright-harbor.jpg",
      websiteUrl: "https://brightharbor.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "julia-tan",
      display_name: "Julia Tan",
      first_name: "Julia",
      last_name: "Tan",
      job_title: "Head of Partnerships",
      photo_url: "./assets/people/julia-tan.jpg",
      company: "Bright Harbor",
      email: "julia@brightharbor.example",
      phone: "+1 555 010 0142",
      mobile: "+1 555 010 0143",
      website_url: "https://brightharbor.example",
    }),
    document: doc("starter-classic", "Portrait and campaign", [
      split(
        [photo("c_photo", 104, 18)],
        [
          text("c_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 24, color: "primary", paddingY: 0 }),
          text("c_title", "{{job_title}}", { color: "#4A5A5E", fontSize: 13, paddingY: 3 }),
          divider("c_div", "accent", 100),
          contact("c_contact", ["email", "phone", "website_url"], "stack", {
            icons: true,
            style: defaultStyle({ fontSize: 12, color: "primary" }),
          }),
        ],
        [24, 76],
        18,
        "middle",
      ),
      cols(
        [
          { blocks: [logo("c_logo", 52)], width: 14 },
          {
            blocks: [
              text("c_brand", "Bright Harbor", { font: "georgia", bold: true, fontSize: 16, color: "#0C3F4A", paddingY: 0 }),
              text("c_line", "Coastal Travel", { fontSize: 11, color: "#4A5A5E", paddingY: 1 }),
            ],
            width: 50,
          },
          { blocks: [{ ...social("c_social", NETWORKS, "badge-circle"), style: defaultStyle({ align: "right" }) }], width: 36 },
        ],
        10,
        "middle",
      ),
      stack([
        banner("c_banner", "Summer sailings are open", "image", { imageUrl: "./assets/banners/bright-harbor.jpg" }),
      ]),
    ], replyCompact),
  },
  {
    id: "logo-left",
    name: "Logo beside details",
    blurb: "Stacked logo, gold rule, and a delivery campaign.",
    category: "brand",
    previewBrand: brand({
      id: "swiftlane",
      name: "Swiftlane",
      company: "Swiftlane",
      primary: "#1B3FA0",
      accent: "#FFD166",
      logoUrl: "./assets/logos/swiftlane.svg",
      bannerUrl: "./assets/banners/swiftlane.jpg",
      websiteUrl: "https://swiftlane.example",
    }),
    previewPerson: person({
      id: "omar-haddad",
      display_name: "Omar Haddad",
      first_name: "Omar",
      last_name: "Haddad",
      job_title: "Customer Operations Lead",
      photo_url: "",
      email: "omar@swiftlane.example",
      phone: "+1 555 018 0163",
      mobile: "+1 555 018 0164",
      company: "Swiftlane",
      website_url: "https://swiftlane.example",
    }),
    document: doc("starter-logo-left", "Logo beside details", [
      cols(
        [
          {
            blocks: [
              logo("ll_logo", 56, "./assets/logos/swiftlane.svg"),
              text("ll_brand", "Swiftlane", { bold: true, fontSize: 15, color: "#1B3FA0", align: "center", paddingY: 4 }),
              text("ll_line", "Local delivery", { fontSize: 11, color: "#5C606A", align: "center", paddingY: 0 }),
            ],
            width: 24,
          },
          rule("#FFD166"),
          {
            blocks: [
              text("ll_name", "{{display_name}}", { bold: true, fontSize: 22, color: "#1B3FA0", paddingY: 0 }),
              text("ll_title", "{{job_title}}", { fontSize: 13, color: "#3E4A45", paddingY: 3 }),
              contact("ll_contact", ["email", "phone", "website_url"], "stack"),
            ],
            width: 74,
          },
        ],
        14,
        "middle",
      ),
      split(
        [spacer("ll_sp", 8)],
        [{ ...social("ll_social", NETWORKS, "badge-square"), style: defaultStyle({ align: "right" }) }],
        [58, 42],
        12,
        "middle",
      ),
      stack([banner("ll_banner", "Now delivering on Sundays", "image", { imageUrl: "./assets/banners/swiftlane.jpg" })]),
    ], replyCompact),
  },
  {
    id: "centered",
    name: "Centered studio",
    blurb: "A centered mark, serif name, and a quiet rule.",
    category: "brand",
    previewBrand: brand({
      id: "larkspur",
      name: "Larkspur",
      company: "Larkspur",
      primary: "#3D3A35",
      accent: "#E7C9A5",
      logoUrl: "./assets/logos/larkspur.svg",
      bannerUrl: "./assets/banners/larkspur.jpg",
      websiteUrl: "https://larkspur.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "helen-voss",
      display_name: "Helen Voss",
      first_name: "Helen",
      last_name: "Voss",
      job_title: "Founding Architect",
      photo_url: "./assets/people/helen-voss.jpg",
      email: "helen@larkspur.example",
      phone: "+1 555 017 0121",
      mobile: "+1 555 017 0122",
      company: "Larkspur",
      website_url: "https://larkspur.example",
    }),
    document: doc("starter-centered", "Centered studio", [
      stack([
        { ...logo("ce_logo", 44, "./assets/logos/larkspur.svg"), style: defaultStyle({ align: "center" }) },
        text("ce_brand", "Larkspur", { font: "georgia", bold: true, fontSize: 15, color: "#3D3A35", align: "center", paddingY: 4 }),
        spacer("ce_sp", 8),
        text("ce_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 24, align: "center", color: "#3D3A35", paddingY: 2 }),
        text("ce_title", "{{job_title}}", { fontSize: 13, color: "#5C606A", align: "center", paddingY: 2 }),
        { ...divider("ce_div", "#E7C9A5", 46), style: defaultStyle({ color: "#E7C9A5", paddingY: 10, align: "center" }) },
        { ...contact("ce_contact", ["email", "phone", "website_url"], "stack"), style: defaultStyle({ fontSize: 12, color: "#3E4A45", align: "center" }) },
        { ...social("ce_social", NETWORKS, "badge-square"), style: defaultStyle({ align: "center" }) },
      ]),
      stack([banner("ce_banner", "Inside the Mill House", "image", { imageUrl: "./assets/banners/larkspur.jpg" })]),
    ], replyCompact),
  },
  {
    id: "split-divider",
    name: "Photo and gold rule",
    blurb: "Portrait, accent rule, and an energy campaign.",
    category: "brand",
    previewBrand: brand({
      id: "greywind",
      name: "Greywind",
      company: "Greywind",
      primary: "#14505C",
      accent: "#F0B562",
      logoUrl: "./assets/logos/greywind.svg",
      bannerUrl: "./assets/banners/greywind.jpg",
      websiteUrl: "https://greywind.example",
    }),
    previewPerson: person({
      id: "marco-silva",
      display_name: "Marco Silva",
      first_name: "Marco",
      last_name: "Silva",
      job_title: "Commercial Director",
      photo_url: "./assets/people/marco-silva.jpg",
      email: "marco@greywind.example",
      phone: "+1 555 014 0177",
      mobile: "+1 555 014 0178",
      company: "Greywind",
      website_url: "https://greywind.example",
    }),
    document: doc("starter-split", "Photo and gold rule", [
      cols(
        [
          { blocks: [photo("sd_photo", 96, 48, "./assets/people/marco-silva.jpg")], width: 22 },
          rule("#F0B562"),
          {
            blocks: [
              text("sd_name", "{{display_name}}", { bold: true, fontSize: 22, color: "#14505C", paddingY: 0 }),
              text("sd_title", "{{job_title}}", { fontSize: 13, color: "#3E4A45", paddingY: 3 }),
              contact("sd_contact", ["email", "phone", "website_url"], "stack"),
            ],
            width: 76,
          },
        ],
        14,
        "middle",
      ),
      stack([social("sd_social", NETWORKS, "badge-square")]),
      split(
        [logo("sd_logo", 36, "./assets/logos/greywind.svg"), text("sd_brand", "Greywind", { bold: true, fontSize: 15, color: "#14505C", paddingY: 0 })],
        [divider("sd_div", "#F0B562", 100)],
        [36, 64],
        12,
        "middle",
      ),
      stack([banner("sd_banner", "Power your business with wind", "image", { imageUrl: "./assets/banners/greywind.jpg" })]),
    ], replyCompact),
  },
  {
    id: "promo",
    name: "Hiring campaign",
    blurb: "Portrait, meeting button, and a team photograph.",
    category: "campaign",
    previewBrand: brand({
      id: "fieldstone",
      name: "Fieldstone",
      company: "Fieldstone",
      primary: "#1F3A5F",
      accent: "#E3B15F",
      logoUrl: "./assets/logos/fieldstone.svg",
      bannerUrl: "./assets/banners/fieldstone.jpg",
      websiteUrl: "https://fieldstone.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "camila-reyes",
      display_name: "Camila Reyes",
      first_name: "Camila",
      last_name: "Reyes",
      job_title: "Senior Account Executive",
      photo_url: "./assets/people/camila-reyes.jpg",
      email: "camila@fieldstone.example",
      phone: "+1 555 013 0110",
      mobile: "+1 555 013 0111",
      company: "Fieldstone",
      website_url: "https://fieldstone.example",
    }),
    document: doc("starter-promo", "Hiring campaign", [
      cols(
        [
          { blocks: [photo("p_photo", 96, 48, "./assets/people/camila-reyes.jpg")], width: 22 },
          rule("#E3B15F"),
          {
            blocks: [
              text("p_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 22, color: "#1F3A5F", paddingY: 0 }),
              text("p_title", "{{job_title}}", { fontSize: 13, color: "#3E4A45", paddingY: 3 }),
              contact("p_contact", ["email", "phone", "website_url"], "stack"),
            ],
            width: 76,
          },
        ],
        14,
        "middle",
      ),
      split(
        [logo("p_logo", 36, "./assets/logos/fieldstone.svg"), text("p_brand", "Fieldstone", { font: "georgia", bold: true, fontSize: 16, color: "#1F3A5F", paddingY: 0 })],
        [banner("p_cta", "Book a meeting", "button", { background: "#1F3A5F", color: "#F4FFFE", padX: 16, padY: 8 })],
        [58, 42],
        12,
        "middle",
      ),
      stack([banner("p_banner", "We're hiring. Come and join us.", "image", { imageUrl: "./assets/banners/fieldstone.jpg" })]),
    ], replyCompact),
  },
  {
    id: "compact",
    name: "Short reply",
    blurb: "A small portrait and one contact line for replies.",
    category: "compact",
    previewBrand: brand({
      id: "greywind-homes",
      name: "Greywind Homes",
      company: "Greywind Homes",
      primary: "#8A3B1E",
      accent: "#F3C58B",
      logoUrl: "./assets/logos/greywind-homes.svg",
      websiteUrl: "https://greywindhomes.example",
    }),
    previewPerson: person({
      id: "anna-lindqvist",
      display_name: "Anna Lindqvist",
      first_name: "Anna",
      last_name: "Lindqvist",
      job_title: "Customer Success Manager",
      photo_url: "./assets/people/anna-lindqvist.jpg",
      email: "anna@greywindhomes.example",
      phone: "+1 555 014 0192",
      mobile: "+1 555 014 0193",
      company: "Greywind Homes",
      website_url: "https://greywindhomes.example",
    }),
    document: doc("starter-compact", "Short reply", [
      split(
        [photo("cp_photo", 56, 28, "./assets/people/anna-lindqvist.jpg")],
        [
          text("cp_name", "{{display_name}}", { bold: true, fontSize: 16, color: "#8A3B1E", paddingY: 0 }),
          text("cp_title", "{{job_title}}", { fontSize: 12, color: "#5C606A", paddingY: 1 }),
          contact("cp_contact", ["email", "phone"], "inline"),
        ],
        [16, 84],
        12,
        "middle",
      ),
      split(
        [logo("cp_logo", 28, "./assets/logos/greywind-homes.svg")],
        [text("cp_brand", "Greywind Homes  ·  Solar and heating", { fontSize: 12, color: "#8A3B1E", paddingY: 0 })],
        [12, 88],
        8,
        "middle",
      ),
    ], replyCompact),
  },
  {
    id: "legal",
    name: "Law firm",
    blurb: "Serif name, portrait, campaign, and a confidentiality line.",
    category: "industry",
    previewBrand: brand({
      id: "meridian",
      name: "Meridian",
      company: "Meridian",
      primary: "#5C2430",
      accent: "#E5C59E",
      logoUrl: "./assets/logos/meridian.svg",
      bannerUrl: "./assets/banners/meridian.jpg",
      websiteUrl: "https://meridian.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "eleanor-marsh",
      display_name: "Eleanor Marsh",
      first_name: "Eleanor",
      last_name: "Marsh",
      job_title: "Senior Partner",
      photo_url: "./assets/people/eleanor-marsh.jpg",
      email: "eleanor@meridian.example",
      phone: "+1 555 017 0188",
      mobile: "+1 555 017 0189",
      company: "Meridian",
      website_url: "https://meridian.example",
    }),
    document: doc("starter-legal", "Law firm", [
      split(
        [
          text("l_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 22, color: "#5C2430", paddingY: 0 }),
          text("l_title", "{{job_title}}", { font: "georgia", fontSize: 13, color: "#5C606A", paddingY: 3 }),
        ],
        [photo("l_photo", 72, 8, "./assets/people/eleanor-marsh.jpg")],
        [74, 26],
        16,
        "middle",
      ),
      stack([
        contact("l_contact", ["email", "phone", "website_url"], "inline"),
        divider("l_rule", "#5C2430", 100),
      ]),
      split(
        [logo("l_logo", 34, "./assets/logos/meridian.svg"), text("l_brand", "Meridian", { font: "georgia", bold: true, fontSize: 16, color: "#5C2430", paddingY: 0 })],
        [{ ...social("l_social", ["linkedin", "website"], "badge-square"), style: defaultStyle({ align: "right" }) }],
        [62, 38],
        12,
        "middle",
      ),
      stack([
        banner("l_banner", "New rules for employers", "image", { imageUrl: "./assets/banners/meridian.jpg" }),
        legal("l_legal", "This email may contain privileged information. If it reached you by mistake, please tell us and delete it.", { font: "georgia", fontSize: 11, color: "#5C606A" }),
      ]),
    ], replyCompact),
  },
  {
    id: "agency",
    name: "Retail portrait",
    blurb: "Square portrait, knitwear campaign, and a warm serif name.",
    category: "brand",
    previewBrand: brand({
      id: "cedar",
      name: "Cedar & Co",
      company: "Cedar & Co",
      primary: "#7A2E26",
      accent: "#F4D6B0",
      logoUrl: "./assets/logos/cedar.svg",
      bannerUrl: "./assets/banners/cedar.jpg",
      websiteUrl: "https://cedar.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "sofia-marin",
      display_name: "Sofia Marin",
      first_name: "Sofia",
      last_name: "Marin",
      job_title: "Brand Director",
      photo_url: "./assets/people/sofia-marin.jpg",
      email: "sofia@cedar.example",
      phone: "+1 555 018 0194",
      mobile: "+1 555 018 0195",
      company: "Cedar & Co",
      website_url: "https://cedar.example",
    }),
    document: doc("starter-agency", "Retail portrait", [
      split(
        [photo("a_photo", 108, 16, "./assets/people/sofia-marin.jpg")],
        [
          text("a_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 22, color: "#7A2E26", paddingY: 0 }),
          text("a_title", "{{job_title}}", { fontSize: 13, color: "#5C606A", paddingY: 3 }),
          contact("a_contact", ["email", "phone", "website_url"], "stack"),
        ],
        [26, 74],
        16,
        "middle",
      ),
      stack([divider("a_div", "#F4D6B0")]),
      split(
        [logo("a_logo", 36, "./assets/logos/cedar.svg"), text("a_brand", "Cedar & Co", { font: "georgia", bold: true, fontSize: 16, color: "#7A2E26", paddingY: 0 })],
        [{ ...social("a_social", ["instagram", "linkedin", "website"], "badge-square"), style: defaultStyle({ align: "right" }) }],
        [58, 42],
        12,
        "middle",
      ),
      stack([banner("a_banner", "The winter edit", "image", { imageUrl: "./assets/banners/cedar.jpg" })]),
    ], replyCompact),
  },
  {
    id: "realty",
    name: "Lodge portrait",
    blurb: "Square portrait, lodge name, and a lakeside campaign.",
    category: "industry",
    previewBrand: brand({
      id: "harbor-pine",
      name: "Harbor & Pine",
      company: "Harbor & Pine",
      primary: "#1B4D3E",
      accent: "#E6C88F",
      logoUrl: "./assets/logos/harbor-pine.svg",
      bannerUrl: "./assets/banners/harbor-pine.jpg",
      websiteUrl: "https://harborpine.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "james-okonkwo",
      display_name: "James Okonkwo",
      first_name: "James",
      last_name: "Okonkwo",
      job_title: "Guest Experience Director",
      photo_url: "./assets/people/james-okonkwo.jpg",
      email: "james@harborpine.example",
      phone: "+1 555 019 0144",
      mobile: "+1 555 019 0145",
      company: "Harbor & Pine",
      website_url: "https://harborpine.example",
    }),
    document: doc("starter-realty", "Lodge portrait", [
      split(
        [photo("re_photo", 108, 16, "./assets/people/james-okonkwo.jpg")],
        [
          text("re_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 22, color: "#1B4D3E", paddingY: 0 }),
          text("re_title", "{{job_title}}", { fontSize: 13, color: "#5C606A", paddingY: 3 }),
          divider("re_div", "#E6C88F"),
          contact("re_contact", ["email", "phone", "website_url"], "stack"),
        ],
        [26, 74],
        16,
        "middle",
      ),
      split(
        [
          logo("re_logo", 34, "./assets/logos/harbor-pine.svg"),
          text("re_brand", "Harbor & Pine", { font: "georgia", bold: true, fontSize: 16, color: "#1B4D3E", paddingY: 0 }),
          text("re_line", "Lodges", { fontSize: 11, color: "#5C606A", paddingY: 1 }),
        ],
        [{ ...social("re_social", NETWORKS, "badge-circle"), style: defaultStyle({ align: "right" }) }],
        [64, 36],
        12,
        "middle",
      ),
      stack([
        banner("re_banner", "Wake up to this", "image", { imageUrl: "./assets/banners/harbor-pine.jpg" }),
        text("re_note", "Spring stays from our lakeside lodges", { fontSize: 12, color: "#5C606A", paddingY: 4 }),
      ]),
    ], replyCompact),
  },
  {
    id: "clinic",
    name: "Clinic",
    blurb: "Round portrait, clinic colors, and an evening-hours banner.",
    category: "industry",
    previewBrand: brand({
      id: "solace",
      name: "Solace",
      company: "Solace",
      primary: "#0F5C56",
      accent: "#F6C6A4",
      logoUrl: "./assets/logos/solace.svg",
      bannerUrl: "./assets/banners/solace.jpg",
      websiteUrl: "https://solace.example",
    }),
    previewPerson: person({
      id: "grace-lin",
      display_name: "Grace Lin",
      first_name: "Grace",
      last_name: "Lin",
      job_title: "Practice Director",
      photo_url: "./assets/people/grace-lin.jpg",
      email: "grace@solace.example",
      phone: "+1 555 011 0182",
      mobile: "+1 555 011 0183",
      company: "Solace",
      website_url: "https://solace.example",
    }),
    document: doc("starter-clinic", "Clinic", [
      cols(
        [
          { blocks: [photo("cl_photo", 96, 48, "./assets/people/grace-lin.jpg")], width: 22 },
          rule("#F6C6A4"),
          {
            blocks: [
              text("cl_name", "{{display_name}}", { bold: true, fontSize: 22, color: "#0F5C56", paddingY: 0 }),
              text("cl_title", "{{job_title}}", { fontSize: 13, color: "#3E4A45", paddingY: 3 }),
              contact("cl_contact", ["email", "phone", "website_url"], "stack"),
            ],
            width: 76,
          },
        ],
        14,
        "middle",
      ),
      split(
        [logo("cl_logo", 34, "./assets/logos/solace.svg"), text("cl_brand", "Solace", { bold: true, fontSize: 16, color: "#0F5C56", paddingY: 0 })],
        [{ ...social("cl_social", NETWORKS, "badge-square"), style: defaultStyle({ align: "right" }) }],
        [58, 42],
        12,
        "middle",
      ),
      stack([
        banner("cl_banner", "Now open evenings", "image", { imageUrl: "./assets/banners/solace.jpg" }),
        legal("cl_legal", "Please do not send medical details by email. Call the practice for urgent matters.", { color: "#5C606A" }),
      ]),
    ], replyCompact),
  },
  {
    id: "field",
    name: "Construction card",
    blurb: "A brand-color card, portrait, and a project banner.",
    category: "industry",
    previewBrand: brand({
      id: "atlas",
      name: "Atlas",
      company: "Atlas",
      primary: "#1C3054",
      accent: "#F4A13B",
      logoUrl: "./assets/logos/atlas.svg",
      bannerUrl: "./assets/banners/atlas.jpg",
      websiteUrl: "https://atlasbuild.example",
    }),
    previewPerson: person({
      id: "mark-sullivan",
      display_name: "Mark Sullivan",
      first_name: "Mark",
      last_name: "Sullivan",
      job_title: "Project Director",
      photo_url: "./assets/people/mark-sullivan.jpg",
      email: "mark@atlasbuild.example",
      phone: "+1 555 013 0174",
      mobile: "+1 555 013 0175",
      company: "Atlas",
      website_url: "https://atlasbuild.example",
    }),
    document: doc("starter-field", "Construction card", [
      {
        ...split(
          [photo("f_photo", 112, 0, "./assets/people/mark-sullivan.jpg")],
          [
            text("f_name", "{{display_name}}", { bold: true, fontSize: 22, color: "#FFFFFF", paddingY: 0 }),
            text("f_title", "{{job_title}}", { fontSize: 13, color: "#F4A13B", paddingY: 3 }),
            divider("f_div", "#F4A13B"),
            contact("f_contact", ["email", "phone", "website_url"], "stack", { icons: false, style: defaultStyle({ fontSize: 12, color: "#FFFFFF" }) }),
          ],
          [28, 72],
          16,
          "middle",
        ),
        background: "#1C3054",
        spacing: { padding: 12, margin: 0 },
      },
      stack([banner("f_banner", "Safe sites. On schedule.", "image", { imageUrl: "./assets/banners/atlas.jpg" })]),
    ], replyCompact),
  },
  {
    id: "executive",
    name: "Capital letter",
    blurb: "Name and portrait on one line, then contacts and a move notice.",
    category: "brand",
    previewBrand: brand({
      id: "oak-river",
      name: "Oak & River",
      company: "Oak & River",
      primary: "#1C2A26",
      accent: "#D9B36C",
      logoUrl: "./assets/logos/oak-river.svg",
      bannerUrl: "./assets/banners/oak-river.jpg",
      websiteUrl: "https://oakriver.example",
      fontStack: "Georgia, Times, serif",
    }),
    previewPerson: person({
      id: "robert-hale",
      display_name: "Robert Hale",
      first_name: "Robert",
      last_name: "Hale",
      job_title: "Managing Director",
      photo_url: "./assets/people/robert-hale.jpg",
      email: "robert@oakriver.example",
      phone: "+1 555 016 0102",
      mobile: "+1 555 016 0103",
      company: "Oak & River",
      website_url: "https://oakriver.example",
    }),
    document: doc("starter-exec", "Capital letter", [
      split(
        [
          text("e_name", "{{display_name}}", { font: "georgia", bold: true, fontSize: 22, color: "#1C2A26", paddingY: 0 }),
          text("e_title", "{{job_title}}", { font: "georgia", fontSize: 13, color: "#5C606A", paddingY: 3 }),
        ],
        [photo("e_photo", 72, 36, "./assets/people/robert-hale.jpg")],
        [74, 26],
        16,
        "middle",
      ),
      stack([divider("e_div", "#1C2A26")]),
      stack([contact("e_contact", ["email", "phone", "website_url"], "inline")]),
      split(
        [logo("e_logo", 34, "./assets/logos/oak-river.svg"), text("e_brand", "Oak & River", { font: "georgia", bold: true, fontSize: 16, color: "#1C2A26", paddingY: 0 })],
        [{ ...social("e_social", ["linkedin", "website"], "badge-square"), style: defaultStyle({ align: "right" }) }],
        [62, 38],
        12,
        "middle",
      ),
      stack([banner("e_banner", "We've moved", "image", { imageUrl: "./assets/banners/oak-river.jpg" })]),
    ], replyCompact),
  },
  {
    id: "rail",
    name: "Photo and social rail",
    blurb: "Portrait, accent rule, stacked social icons, and a report banner.",
    category: "photo",
    previewBrand: brand({
      id: "northline",
      name: "Northline",
      company: "Northline",
      primary: "#0F3D5C",
      accent: "#F2C14E",
      logoUrl: "./assets/logos/northline.svg",
      bannerUrl: "./assets/banners/northline.jpg",
      websiteUrl: "https://northline.example",
    }),
    previewPerson: person({
      id: "maya-collins",
      display_name: "Maya Collins",
      first_name: "Maya",
      last_name: "Collins",
      job_title: "Head of Strategy",
      photo_url: "./assets/people/maya-collins.jpg",
      email: "maya@northline.example",
      phone: "+1 555 014 0120",
      mobile: "+1 555 014 0121",
      company: "Northline",
      website_url: "https://northline.example",
    }),
    document: doc("starter-rail", "Photo and social rail", [
      cols(
        [
          { blocks: [photo("rail_photo", 76, 38)], width: 18 },
          rule("#F2C14E"),
          {
            blocks: [
              text("rail_name", "{{display_name}}", { bold: true, fontSize: 22, color: "#0F3D5C", paddingY: 0 }),
              text("rail_title", "{{job_title}}", { color: "#3E4A45", fontSize: 13, paddingY: 3 }),
              contact("rail_contact", ["email", "phone", "website_url"], "stack"),
            ],
            width: 68,
          },
          {
            blocks: [
              { ...social("rail_social_in", ["linkedin"], "badge-square"), style: defaultStyle({ align: "center" }) },
              spacer("rail_social_gap_1", 4),
              { ...social("rail_social_x", ["x"], "badge-square"), style: defaultStyle({ align: "center" }) },
              spacer("rail_social_gap_2", 4),
              { ...social("rail_social_web", ["website"], "badge-square"), style: defaultStyle({ align: "center" }) },
            ],
            width: 12,
          },
        ],
        12,
        "middle",
      ),
      cols(
        [
          { blocks: [logo("rail_logo", 34, "./assets/logos/northline.svg")], width: 10 },
          {
            blocks: [
              text("rail_brand", "Northline", { bold: true, fontSize: 15, color: "#0F3D5C", paddingY: 0 }),
              text("rail_line", "Advisory", { fontSize: 11, color: "#5C606A", paddingY: 1 }),
            ],
            width: 28,
          },
          { blocks: [divider("rail_div", "#F2C14E", 100)], width: 62 },
        ],
        10,
        "middle",
      ),
      stack([banner("rail_banner", "The 2027 market outlook", "image", { imageUrl: "./assets/banners/northline.jpg" })]),
    ], replyCompact),
  },
  {
    id: "minimal",
    name: "Text and mark",
    blurb: "No portrait. Name, contacts, and the company mark.",
    category: "compact",
    previewBrand: brand({
      id: "northwind",
      name: "Northwind",
      company: "Northwind",
      primary: "#243044",
      accent: "#8EC5F0",
      logoUrl: "./assets/logos/northwind.svg",
      websiteUrl: "https://northwind.example",
    }),
    previewPerson: person({
      id: "daniel-yoon",
      display_name: "Daniel Yoon",
      first_name: "Daniel",
      last_name: "Yoon",
      job_title: "Head of Freight",
      photo_url: "",
      email: "daniel@northwind.example",
      phone: "+1 555 015 0171",
      mobile: "+1 555 015 0172",
      company: "Northwind",
      website_url: "https://northwind.example",
    }),
    document: doc("starter-minimal", "Text and mark", [
      stack([
        text("m_name", "{{display_name}}", { bold: true, fontSize: 20, color: "ink", paddingY: 0 }),
        text("m_title", "{{job_title}}", { color: "muted", fontSize: 13, paddingY: 2 }),
        divider("m_div", "#8EC5F0"),
        contact("m_contact", ["email", "phone", "website_url"], "stack", { icons: false }),
      ]),
      split(
        [logo("m_logo", 40, "./assets/logos/northwind.svg")],
        [{ ...social("m_social", ["linkedin", "website"], "mono"), style: defaultStyle({ align: "right" }) }],
        [28, 72],
        12,
        "middle",
      ),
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
