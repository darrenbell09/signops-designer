export const SCHEMA_VERSION = 2 as const;
export const LEGACY_SCHEMA_VERSION = 1 as const;

export type BrandColor = "primary" | "accent" | "ink" | "muted";
/** Validated `#RRGGBB` colour. */
export type HexColor = `#${string}`;
/** Brand kit token, or a validated `#RRGGBB` hex for text/legal/contact colour. */
export type StyleColor = BrandColor | HexColor;
export type BrandFont = "brand" | "arial" | "georgia";
export type Align = "left" | "center" | "right";
export type VAlign = "top" | "middle" | "bottom";
export type ContactLayout = "inline" | "stack";
export type SocialNetwork =
  | "linkedin"
  | "x"
  | "github"
  | "facebook"
  | "instagram"
  | "youtube"
  | "tiktok"
  | "threads"
  | "bluesky"
  | "mastodon"
  | "website";
export type ImageSource = "brand" | "person" | "custom";
export type SocialIconStyle = "brand" | "mono" | "badge-circle" | "badge-square";
export type SocialLink = { kind: "token"; token: string } | { kind: "url"; url: string };
export type SocialItem = {
  id: string;
  network: SocialNetwork;
  link: SocialLink;
};
export type BannerMode = "button" | "image";
export type LineStyle = "solid" | "dashed" | "dotted";
export type LabelStyle = "none" | "short" | "full";
export type WidthPreset = "1" | "1:1" | "1:2" | "2:1" | "1:1:1" | "1:1:1:1";

export type BlockStyle = {
  color: StyleColor;
  font: BrandFont;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number;
  align: Align;
  bold: boolean;
  paddingY: number;
  link: string;
};

export type Visibility = {
  hideOnReply: boolean;
  hideOnMobile: boolean;
};

export type BoxSpacing = {
  padding: number;
  margin: number;
};

type BlockBase = {
  id: string;
  style: BlockStyle;
  spacing: BoxSpacing;
  visibility: Visibility;
};

export type LogoBlock = BlockBase & {
  type: "logo";
  width: number;
  href: string;
  source: ImageSource;
  src: string;
  radius: number;
  alt: string;
};

export type PhotoBlock = BlockBase & {
  type: "photo";
  size: number;
  source: ImageSource;
  src: string;
  radius: number;
  alt: string;
  href: string;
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
  icons: boolean;
  labelStyle: LabelStyle;
};

export type SocialBlock = BlockBase & {
  type: "social";
  networks: SocialItem[];
  iconStyle: SocialIconStyle;
  size: number;
  color: BrandColor;
  iconGap: number;
};

export type BannerBlock = BlockBase & {
  type: "banner";
  mode: BannerMode;
  label: string;
  href: string;
  imageUrl: string;
  background: StyleColor;
  color: StyleColor;
  padX: number;
  padY: number;
};

export type LegalBlock = BlockBase & {
  type: "legal";
  content: string;
};

export type DividerBlock = BlockBase & {
  type: "divider";
  lineStyle: LineStyle;
  thickness: number;
  widthPercent: number;
};

export type SpacerBlock = BlockBase & {
  type: "spacer";
  height: number;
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
  | SpacerBlock;

export type BlockType = Block["type"];

export type LayoutColumn = {
  id: string;
  width: number;
  blocks: Block[];
  spacing: BoxSpacing;
  background: string;
  borderWidth: number;
  borderColor: string;
  valign: VAlign;
};

export type LayoutRow = {
  id: string;
  columns: LayoutColumn[];
  valign: VAlign;
  gap: number;
  spacing: BoxSpacing;
  background: string;
  borderWidth: number;
  borderColor: string;
  visibility: Visibility;
};

export type DarkModeColors = {
  text: string;
  muted: string;
  link: string;
  icon: string;
};

export const DEFAULT_SIGNATURE_WIDTH = 560;
export const MIN_SIGNATURE_WIDTH = 320;
export const MAX_SIGNATURE_WIDTH = 640;

export type SignatureDocument = {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  name: string;
  brandKitId: string;
  /** Outer signature table width in pixels. Missing values load as 560. */
  width: number;
  darkMode: DarkModeColors;
  newMessage: LayoutRow[];
  reply: LayoutRow[];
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
  facebook_url: string;
  instagram_url: string;
  youtube_url: string;
  tiktok_url: string;
  threads_url: string;
  bluesky_url: string;
  mastodon_url: string;
  website_url: string;
};

export type FieldToken = {
  key: keyof Person | "brand_name" | "website_url";
  label: string;
  group: "employee" | "social" | "brand";
};

export type RenderVariant = "newMessage" | "reply";
export type RenderAppearance = "light" | "dark";

export type RenderOptions = {
  person: Person;
  brand: BrandKit;
  variant: RenderVariant;
  appearance?: RenderAppearance;
  mobile?: boolean;
  darkMode?: DarkModeColors;
  /** Outer table width. Defaults to the document width, or 560. */
  width?: number;
  /** Canvas column previews may be narrower than the 320px signature minimum. */
  columnPreview?: boolean;
  /** Gallery thumbs only: draw dashed logo/photo tiles when media is missing. */
  galleryPlaceholders?: boolean;
};

export type DeliverabilityWarning = {
  code: string;
  blockId: string | null;
  message: string;
};

export type DropTarget =
  | { kind: "row"; index: number }
  | { kind: "stack"; columnId: string; index: number }
  | { kind: "beside"; blockId: string; side: "left" | "right" };
