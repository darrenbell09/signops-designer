import assert from "node:assert/strict";
import test from "node:test";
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
  addSocialItem,
  createSocialItem,
  moveSocialItem,
  parseSocialItems,
  removeSocialItem,
} from "../src/model/social.ts";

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
  assert.match(html, /width="14"/);
});
