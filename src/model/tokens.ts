import type { BrandKit, FieldToken, Person } from "./types.ts";

export const FIELD_TOKENS: FieldToken[] = [
  { key: "display_name", label: "Display name", group: "employee" },
  { key: "first_name", label: "First name", group: "employee" },
  { key: "last_name", label: "Last name", group: "employee" },
  { key: "job_title", label: "Job title", group: "employee" },
  { key: "email", label: "Email", group: "employee" },
  { key: "phone", label: "Phone", group: "employee" },
  { key: "mobile", label: "Mobile", group: "employee" },
  { key: "department", label: "Department", group: "employee" },
  { key: "office", label: "Office", group: "employee" },
  { key: "company", label: "Company", group: "employee" },
  { key: "photo_url", label: "Photo URL", group: "employee" },
  { key: "linkedin_url", label: "LinkedIn URL", group: "employee" },
  { key: "x_url", label: "X URL", group: "employee" },
  { key: "github_url", label: "GitHub URL", group: "employee" },
  { key: "facebook_url", label: "Facebook URL", group: "employee" },
  { key: "instagram_url", label: "Instagram URL", group: "employee" },
  { key: "youtube_url", label: "YouTube URL", group: "employee" },
  { key: "tiktok_url", label: "TikTok URL", group: "employee" },
  { key: "threads_url", label: "Threads URL", group: "employee" },
  { key: "bluesky_url", label: "Bluesky URL", group: "employee" },
  { key: "mastodon_url", label: "Mastodon URL", group: "employee" },
  { key: "website_url", label: "Website URL", group: "employee" },
  { key: "brand_name", label: "Brand name", group: "brand" },
];

const TOKEN_RE = /\{\{\s*([a-z0-9_]+)\s*\}\}/gi;

export function fieldCatalog(): FieldToken[] {
  return FIELD_TOKENS.map((token) => ({ ...token }));
}

export function knownTokenKeys(): Set<string> {
  return new Set(FIELD_TOKENS.map((token) => token.key));
}

export function listTokens(text: string): string[] {
  const keys: string[] = [];
  for (const match of text.matchAll(TOKEN_RE)) {
    const key = match[1];
    if (key) keys.push(key);
  }
  return keys;
}

export function unknownTokens(text: string): string[] {
  const known = knownTokenKeys();
  return [...new Set(listTokens(text).filter((key) => !known.has(key)))];
}

export function resolveToken(key: string, person: Person, brand: BrandKit): string {
  if (key === "brand_name") return brand.company;
  if (key === "website_url") return person.website_url || brand.websiteUrl;
  if (key in person) {
    const value = person[key as keyof Person];
    return typeof value === "string" ? value : "";
  }
  return "";
}

export function mergeText(text: string, person: Person, brand: BrandKit): string {
  return text.replace(TOKEN_RE, (_full, key: string) => resolveToken(key, person, brand));
}

export const SAMPLE_PERSON: Person = {
  id: "nia-voss",
  display_name: "Nia Voss",
  first_name: "Nia",
  last_name: "Voss",
  job_title: "VP Engineering",
  email: "nia.voss@brightharbor.example",
  phone: "+1 555 0100",
  mobile: "+1 555 0101",
  department: "Engineering",
  office: "Millbrook",
  company: "Bright Harbor Co",
  photo_url: "",
  linkedin_url: "https://www.linkedin.com/in/example",
  x_url: "https://x.com/example",
  github_url: "",
  facebook_url: "",
  instagram_url: "https://www.instagram.com/example",
  youtube_url: "",
  tiktok_url: "",
  threads_url: "",
  bluesky_url: "",
  mastodon_url: "",
  website_url: "https://brightharbor.example",
};

export const SAMPLE_BRAND: BrandKit = {
  id: "brightharbor",
  name: "Bright Harbor",
  company: "Bright Harbor Co",
  primary: "#0F766E",
  accent: "#C45C26",
  ink: "#11181C",
  muted: "#4B5B60",
  fontStack: "Arial, Helvetica, sans-serif",
  logoUrl: "./assets/logo.svg",
  bannerUrl: "",
  websiteUrl: "https://brightharbor.example",
  disclaimer: "This message is intended only for the named recipient.",
  logoDarkOnTransparent: false,
};
