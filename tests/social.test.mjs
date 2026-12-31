import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  loadDocument,
  renderSignature,
  saveDocument,
  starterById,
} from "../dist/signops-designer.mjs";
import { LAYOUT_PRESETS } from "../src/model/presets.ts";
import {
  SOCIAL_NETWORKS,
  addSocialItem,
  createSocialItem,
  moveSocialItem,
  parseSocialItems,
  removeSocialItem,
} from "../src/model/social.ts";
import { brandSocialIconSrc } from "../src/render/social.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const EXPECTED_NETWORK_LABELS = {
  linkedin: "LinkedIn",
  x: "X",
  github: "GitHub",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  threads: "Threads",
  bluesky: "Bluesky",
  mastodon: "Mastodon",
  website: "Website",
};

function socialDocument(networks, iconStyle = "brand") {
  const doc = starterById("classic");
  const block = doc.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.type === "social");
  assert.ok(block && block.type === "social");
  block.networks = networks;
  block.iconStyle = iconStyle;
  return doc;
}

test("blank layout preset is first and starts with one empty row", () => {
  assert.equal(LAYOUT_PRESETS[0]?.id, "blank");
  const rows = LAYOUT_PRESETS[0].rows();
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.columns[0]?.blocks.length, 0);
});

test("legacy social network names migrate to profile-field links", () => {
  const items = parseSocialItems(["linkedin", "website"]);
  assert.equal(items.length, 2);
  assert.equal(items[0]?.network, "linkedin");
  assert.deepEqual(items[0]?.link, { kind: "token", token: "linkedin_url" });
});

test("social links accept https URLs and profile tokens, and reject other schemes", () => {
  const items = parseSocialItems([
    { id: "a", network: "linkedin", link: { kind: "url", url: "https://www.linkedin.com/company/brightharbor" } },
    { id: "b", network: "x", link: { kind: "token", token: "x_url" } },
    { id: "c", network: "website", link: { kind: "url", url: "http://brightharbor.example" } },
    { id: "d", network: "github", link: { kind: "url", url: "javascript:alert(1)" } },
  ]);
  assert.deepEqual(items[0]?.link, { kind: "url", url: "https://www.linkedin.com/company/brightharbor" });
  assert.deepEqual(items[1]?.link, { kind: "token", token: "x_url" });
  assert.deepEqual(items[2]?.link, { kind: "token", token: "website_url" });
  assert.deepEqual(items[3]?.link, { kind: "token", token: "github_url" });
});

test("networks can be added, removed, and reordered", () => {
  let items = [createSocialItem("linkedin"), createSocialItem("website")];
  items = addSocialItem(items, "github");
  assert.deepEqual(items.map((item) => item.network), ["linkedin", "website", "github"]);
  items = moveSocialItem(items, items[2].id, -1);
  assert.deepEqual(items.map((item) => item.network), ["linkedin", "github", "website"]);
  items = removeSocialItem(items, items[0].id);
  assert.deepEqual(items.map((item) => item.network), ["github", "website"]);
});

test("saved social documents round-trip company URLs and network order", () => {
  const doc = socialDocument([
    createSocialItem("website"),
    { id: "company", network: "linkedin", link: { kind: "url", url: "https://www.linkedin.com/company/brightharbor" } },
  ]);
  const loaded = loadDocument(saveDocument(doc));
  const block = loaded.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.type === "social");
  assert.ok(block && block.type === "social");
  assert.deepEqual(block.networks.map((item) => item.network), ["website", "linkedin"]);
  assert.deepEqual(block.networks[1]?.link, { kind: "url", url: "https://www.linkedin.com/company/brightharbor" });
});

test("email HTML uses hosted PNG icons and resolved links", () => {
  const doc = socialDocument([
    createSocialItem("linkedin"),
    { id: "company", network: "linkedin", link: { kind: "url", url: "https://www.linkedin.com/company/brightharbor" } },
    createSocialItem("website"),
  ], "mono");
  const { html, text } = renderSignature({
    document: doc,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /src="\.\/assets\/social\/mono\/ink\/linkedin\.png"/);
  assert.match(html, /src="\.\/assets\/social\/mono\/ink\/website\.png"/);
  assert.match(html, /href="https:\/\/www\.linkedin\.com\/in\/example"/);
  assert.match(html, /href="https:\/\/www\.linkedin\.com\/company\/brightharbor"/);
  assert.match(html, /href="https:\/\/brightharbor\.example\/?"/);
  assert.doesNotMatch(html, /<svg/i);
  assert.match(text, /https:\/\/www\.linkedin\.com\/company\/brightharbor/);
});

test("badge styles render a white icon on a colored cell", () => {
  const doc = socialDocument([createSocialItem("linkedin")], "badge-square");
  const { html } = renderSignature({
    document: doc,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /src="\.\/assets\/social\/white\/linkedin\.png"/);
  assert.match(html, /background:#121715/);
  assert.match(html, /width="16"/);
});

test("brand icons keep the tiled brand PNG in dark appearance", () => {
  const doc = socialDocument([
    createSocialItem("x"),
    createSocialItem("website"),
    createSocialItem("linkedin"),
  ], "brand");
  const { html } = renderSignature({
    document: doc,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  });
  assert.match(html, /src="\.\/assets\/social\/brand\/x\.png"/);
  assert.match(html, /src="\.\/assets\/social\/brand\/website\.png"/);
  assert.match(html, /src="\.\/assets\/social\/brand\/linkedin\.png"/);
  assert.doesNotMatch(html, /social\/white\/(?:x|website)\.png/);
});

test("brand tile PNGs exist at @2x dimensions", () => {
  const brandDir = join(ROOT, "demo/assets/social/brand");
  const files = readdirSync(brandDir).filter((name) => name.endsWith(".png"));
  assert.ok(files.length >= 11, "expected the full brand icon set");
  for (const name of files) {
    const buf = readFileSync(join(brandDir, name));
    assert.equal(buf[0], 0x89);
    assert.equal(buf[1], 0x50);
    // IHDR width/height are big-endian at bytes 16..23 for a standard PNG.
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    assert.equal(width, 52, name);
    assert.equal(height, 52, name);
  }
});

test("social network picker labels are full title-case names", () => {
  assert.equal(SOCIAL_NETWORKS.length, Object.keys(EXPECTED_NETWORK_LABELS).length);
  for (const network of SOCIAL_NETWORKS) {
    assert.equal(network.label, EXPECTED_NETWORK_LABELS[network.id], network.id);
    assert.match(network.label, /^[A-Z0-9]/);
    assert.doesNotMatch(network.label, /^(link|webs|gith|yout|face)$/i);
    assert.match(brandSocialIconSrc(network.id), new RegExp(`/brand/${network.id}\\.png$`));
  }
  const css = readFileSync(join(ROOT, "src/editor/css.ts"), "utf8");
  assert.match(css, /\.sod-social-picker\{/);
  assert.match(css, /minmax\(76px/);
  assert.match(css, /white-space:normal/);
  const inspector = readFileSync(join(ROOT, "src/editor/socialInspector.ts"), "utf8");
  assert.match(inspector, /sod-social-pick-label/);
  assert.match(inspector, /network\.label/);
  assert.doesNotMatch(inspector, /n\.slice\(0,\s*4\)|n\[:4\]/);
});

test("added social networks stay full strength with an Added marker", () => {
  const css = readFileSync(join(ROOT, "src/editor/css.ts"), "utf8");
  assert.doesNotMatch(css, /\.sod-social-pick:disabled,\.sod-social-pick\.is-added\{opacity:\.48/);
  assert.match(css, /\.sod-social-pick\.is-added\{[^}]*cursor:default/);
  assert.match(css, /\.sod-social-pick:disabled\{[^}]*color:var\(--so-faint\)/);
  assert.match(css, /\.sod-social-pick-added\{/);
  const inspector = readFileSync(join(ROOT, "src/editor/socialInspector.ts"), "utf8");
  assert.match(inspector, /sod-social-pick-added/);
  assert.match(inspector, /"Added"/);
  assert.match(inspector, /aria-disabled/);
  assert.doesNotMatch(inspector, /btn\.disabled = true/);
});
