export const SCHEMA_VERSION = 1 as const;

export type BrandColor = "primary" | "accent" | "ink" | "muted";
export type BrandFont = "brand" | "arial" | "georgia";
export type Align = "left" | "center" | "right";
export type ContactLayout = "inline" | "stack";
export type SocialNetwork = "linkedin" | "x" | "website" | "github";

export type BlockStyle = {
  color: BrandColor;
  font: BrandFont;
  fontSize: number;
  align: Align;
  bold: boolean;
  paddingY: number;
};

type BlockBase = {
  id: string;
  style: BlockStyle;
};

export type LogoBlock = BlockBase & {
  type: "logo";
  width: number;
  href: string;
};

export type PhotoBlock = BlockBase & {
  type: "photo";
  size: number;
};

export type TextBlock = BlockBase & {
  type: "text";
  content: string;
};

export type ContactBlock = BlockBase & {
  type: "contact";
  fields: string[];
  separator: string;
  layout: ContactLayout;
};

export type SocialBlock = BlockBase & {
  type: "social";
  networks: SocialNetwork[];
};

export type BannerBlock = BlockBase & {
  type: "banner";
  label: string;
  href: string;
  imageUrl: string;
};

export type LegalBlock = BlockBase & {
  type: "legal";
  content: string;
};

export type DividerBlock = BlockBase & {
  type: "divider";
};

export type SpacerBlock = BlockBase & {
  type: "spacer";
  height: number;
};

export type ColumnsBlock = BlockBase & {
  type: "columns";
  columns: [Block[], Block[]];
};

export type Block =
  | LogoBlock
  | PhotoBlock
  | TextBlock
  | ContactBlock
  | SocialBlock
  | BannerBlock
  | LegalBlock
  | DividerBlock
  | SpacerBlock
  | ColumnsBlock;

export type BlockType = Block["type"];

export type SignatureDocument = {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  name: string;
  brandKitId: string;
  newMessage: Block[];
  reply: Block[];
  updatedAt: string;
};

export type BrandKit = {
  id: string;
  name: string;
  company: string;
  primary: string;
  accent: string;
  ink: string;
  muted: string;
  fontStack: string;
  logoUrl: string;
  bannerUrl: string;
  websiteUrl: string;
  disclaimer: string;
  logoDarkOnTransparent: boolean;
};

export type Person = {
  id: string;
  display_name: string;
  first_name: string;
  last_name: string;
  job_title: string;
  email: string;
  phone: string;
  mobile: string;
  department: string;
  office: string;
  company: string;
  photo_url: string;
  linkedin_url: string;
  x_url: string;
  github_url: string;
  website_url: string;
};

export type FieldToken = {
  key: keyof Person | "brand_name" | "website_url";
  label: string;
  group: "employee" | "brand";
};

export type RenderVariant = "newMessage" | "reply";
export type RenderAppearance = "light" | "dark";

export type RenderOptions = {
  person: Person;
  brand: BrandKit;
  variant: RenderVariant;
  appearance?: RenderAppearance;
};

export type DeliverabilityWarning = {
  code: string;
  blockId: string | null;
  message: string;
};
