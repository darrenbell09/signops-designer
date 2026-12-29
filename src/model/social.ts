import { newId } from "./ids.ts";
import type { SocialIconStyle, SocialItem, SocialLink, SocialNetwork } from "./types.ts";

export type SocialNetworkInfo = {
  id: SocialNetwork;
  label: string;
  token: string;
};

export const SOCIAL_NETWORKS: SocialNetworkInfo[] = [
  { id: "linkedin", label: "LinkedIn", token: "linkedin_url" },
  { id: "x", label: "X", token: "x_url" },
  { id: "github", label: "GitHub", token: "github_url" },
  { id: "facebook", label: "Facebook", token: "facebook_url" },
  { id: "instagram", label: "Instagram", token: "instagram_url" },
  { id: "youtube", label: "YouTube", token: "youtube_url" },
  { id: "tiktok", label: "TikTok", token: "tiktok_url" },
  { id: "threads", label: "Threads", token: "threads_url" },
  { id: "bluesky", label: "Bluesky", token: "bluesky_url" },
  { id: "mastodon", label: "Mastodon", token: "mastodon_url" },
  { id: "website", label: "Website", token: "website_url" },
];

export const URL_TOKENS = SOCIAL_NETWORKS.map((item) => item.token);

const NETWORK_IDS = new Set<string>(SOCIAL_NETWORKS.map((item) => item.id));
const TOKEN_IDS = new Set<string>(URL_TOKENS);

export function isSocialNetwork(value: unknown): value is SocialNetwork {
  return typeof value === "string" && NETWORK_IDS.has(value);
}

export function isSocialIconStyle(value: unknown): value is SocialIconStyle {
  return value === "brand" || value === "mono" || value === "badge-circle" || value === "badge-square";
}

export function isUrlToken(value: string): boolean {
  return TOKEN_IDS.has(value);
}

export function isHttpsUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function networkInfo(network: SocialNetwork): SocialNetworkInfo {
  const found = SOCIAL_NETWORKS.find((item) => item.id === network);
  if (!found) throw new Error(`Unknown social network: ${network}`);
  return found;
}

export function defaultSocialLink(network: SocialNetwork): SocialLink {
  return { kind: "token", token: networkInfo(network).token };
}

export function createSocialItem(network: SocialNetwork, link: SocialLink = defaultSocialLink(network)): SocialItem {
  return { id: newId("soc"), network, link };
}

export function defaultSocialItems(): SocialItem[] {
  return [createSocialItem("linkedin"), createSocialItem("website")];
}

export function parseSocialLink(value: unknown, network: SocialNetwork): SocialLink {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return defaultSocialLink(network);
  const raw = value as Record<string, unknown>;
  if (raw.kind === "url" && typeof raw.url === "string") {
    const url = raw.url.trim();
    if (!url) return { kind: "url", url: "" };
    if (isHttpsUrl(url)) return { kind: "url", url };
  }
  if (raw.kind === "token" && typeof raw.token === "string" && isUrlToken(raw.token)) {
    return { kind: "token", token: raw.token };
  }
  return defaultSocialLink(network);
}

export function parseSocialItems(value: unknown): SocialItem[] {
  if (!Array.isArray(value)) return defaultSocialItems();
  const items: SocialItem[] = [];
  for (const entry of value.slice(0, 12)) {
    if (typeof entry === "string" && isSocialNetwork(entry)) {
      items.push(createSocialItem(entry));
      continue;
    }
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
    const raw = entry as Record<string, unknown>;
    if (!isSocialNetwork(raw.network)) continue;
    items.push({
      id: typeof raw.id === "string" && raw.id ? raw.id : newId("soc"),
      network: raw.network,
      link: parseSocialLink(raw.link, raw.network),
    });
  }
  return items;
}

export function parseSocialIconStyle(value: unknown): SocialIconStyle {
  if (isSocialIconStyle(value)) return value;
  if (value === "solid") return "badge-square";
  if (value === "outline" || value === "text") return "mono";
  return "brand";
}

export function addSocialItem(items: SocialItem[], network: SocialNetwork): SocialItem[] {
  if (items.length >= 12) return items;
  return [...items, createSocialItem(network)];
}

export function removeSocialItem(items: SocialItem[], id: string): SocialItem[] {
  return items.filter((item) => item.id !== id);
}

export function moveSocialItem(items: SocialItem[], id: string, delta: number): SocialItem[] {
  const index = items.findIndex((item) => item.id === id);
  const next = index + delta;
  if (index < 0 || next < 0 || next >= items.length) return items;
  const copy = items.slice();
  const [item] = copy.splice(index, 1);
  if (!item) return items;
  copy.splice(next, 0, item);
  return copy;
}

export function patchSocialItem(items: SocialItem[], id: string, patch: Partial<SocialItem>): SocialItem[] {
  return items.map((item) => (item.id === id ? { ...item, ...patch, id: item.id } : item));
}
