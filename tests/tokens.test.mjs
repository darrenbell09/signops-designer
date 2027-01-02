import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = JSON.parse(readFileSync(join(root, "tokens/signops.tokens.json"), "utf8"));
const css = readFileSync(join(root, "tokens/signops.tokens.css"), "utf8");

function cssVar(name) {
  const match = css.match(new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:\\s*([^;]+);`));
  assert.ok(match, `missing ${name} in tokens CSS`);
  return match[1].trim();
}

test("tokens match the SignOps site ink, paper, and type", () => {
  assert.equal(json.color.accent, "#17191C");
  assert.equal(json.color.primaryBtn, "#17191C");
  assert.equal(json.color.bg, "#FFFFFF");
  assert.equal(json.color.accentSoft, "#FBE1D1");
  assert.match(json.type.font, /Inter/);
  assert.match(json.type.fontHeading, /Source Serif 4/);
  assert.match(json.type.fontMono, /JetBrains Mono/);
  assert.equal(json.radius.pill, "999px");
  assert.equal(json.radius.card, "24px");
  assert.equal(json.meta.version, "steep");
});

test("token CSS custom properties match the JSON source", () => {
  assert.equal(cssVar("--so-accent"), json.color.accent);
  assert.equal(cssVar("--so-primary-btn"), json.color.primaryBtn);
  assert.equal(cssVar("--so-bg"), json.color.bg);
  assert.equal(cssVar("--so-ink"), json.color.ink);
  assert.equal(cssVar("--so-accent-mid"), json.color.accentMid);
  assert.equal(cssVar("--so-radius-pill"), json.radius.pill);
  assert.equal(cssVar("--so-radius-card"), json.radius.card);
  assert.equal(cssVar("--so-ease"), json.motion.ease);
  assert.match(cssVar("--so-font"), /Inter/);
  assert.match(cssVar("--so-font-mono"), /JetBrains Mono/);
});

test("self-hosted Inter, Source Serif 4, and JetBrains Mono font files are present", () => {
  const fonts = join(root, "demo/fonts");
  assert.ok(readFileSync(join(fonts, "inter-latin-opsz-normal.woff2")).length > 1000);
  assert.ok(readFileSync(join(fonts, "source-serif-4-latin-wght-normal.woff2")).length > 1000);
  assert.ok(readFileSync(join(fonts, "jetbrains-mono-latin-wght-normal.woff2")).length > 1000);
  const license = readFileSync(join(fonts, "LICENSE.txt"), "utf8");
  assert.match(license, /Inter/);
  assert.match(license, /Source Serif 4/);
  assert.match(license, /JetBrains Mono/);
  assert.match(license, /SIL Open Font License/);
  assert.doesNotMatch(license, /IBM Plex/);
});

test("designer chrome CSS consumes token variables, not the old teal hardcodes", () => {
  const designerCss = readFileSync(join(root, "src/editor/css.ts"), "utf8");
  assert.match(designerCss, /var\(--so-accent\)/);
  assert.match(designerCss, /var\(--so-font\)/);
  assert.doesNotMatch(designerCss, /IBM Plex/);
  assert.doesNotMatch(designerCss, /#0B3D2E/);
});
