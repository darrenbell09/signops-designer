import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const designerCss = readFileSync(new URL("../src/editor/css.ts", import.meta.url), "utf8");
const commandSource = readFileSync(new URL("../demo/command.ts", import.meta.url), "utf8");
const mainSource = readFileSync(new URL("../demo/main.ts", import.meta.url), "utf8");
const mountSource = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
const inspectorSource = readFileSync(new URL("../src/editor/inspector.ts", import.meta.url), "utf8");
const canvasSource = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");
const domSource = readFileSync(new URL("../src/editor/dom.ts", import.meta.url), "utf8");
const demoCss = readFileSync(new URL("../demo/demo.css", import.meta.url), "utf8");

test("slider track is tall enough to hit and keeps a focus ring", () => {
  assert.match(designerCss, /\.sod-slider input\[type="range"\]\{[^}]*height:24px/);
  assert.doesNotMatch(designerCss, /\.sod-slider input\[type="range"\]\{[^}]*outline:none/);
});

test("command menu keeps the panel mounted while the active item moves", () => {
  assert.match(commandSource, /const markActive = /);
  assert.match(commandSource, /scrollIntoView\(\{ block: "nearest" \}\)/);
  assert.match(commandSource, /opener\?\.focus\(\)/);
  assert.match(commandSource, /event\.key === "Tab"/);
});

test("designer command jumps remount the open signature", () => {
  assert.match(mainSource, /function openSignature\(id: string\)/);
  assert.match(mainSource, /run: \(\) => openSignature\(sig\.id\)/);
  assert.match(mainSource, /state\.designer\.destroy\(\)/);
});

test("slider commits restore focus to the same control", () => {
  assert.match(inspectorSource, /querySelector<HTMLInputElement>\(`\.sod-slider input\[aria-label="\$\{label\}"\]`\)\?\.focus\(\)/);
  assert.match(canvasSource, /"Del"/);
  assert.match(domSource, /target\.type === "range"/);
  assert.match(mountSource, /event\.key\.toLowerCase\(\) === "s"/);
});

test("designer canvas can shrink below the signature layout width", () => {
  assert.match(designerCss, /\.sod-grid > \*\{min-width:0(?:;min-height:0)?\}/);
  assert.match(designerCss, /\.sod-canvas\{[^}]*min-width:0/);
  assert.match(designerCss, /\.sod-mail\{[^}]*max-width:min\(640px,100%\)/);
});

test("layout canvas exposes drop zones and column splitters", () => {
  assert.match(designerCss, /\.sod-layout-cols\{display:grid/);
  assert.match(designerCss, /\.sod-root\.sod-dragging \.sod-insert/);
  assert.match(canvasSource, /kind: "beside"/);
  assert.match(canvasSource, /Drag to resize columns/);
  assert.match(canvasSource, /event\.key === "Enter" \|\| event\.key === " "/);
  assert.match(canvasSource, /getData\("text\/plain"\)/);
  assert.match(mountSource, /event\.key === "Escape"/);
});

test("mobile shell and nav can shrink inside the viewport", () => {
  assert.match(demoCss, /\.nav\{display:flex;flex-direction:row;flex-wrap:wrap;gap:4px;overflow:visible;padding:8px;min-width:0;max-width:100%\}/);
  assert.match(demoCss, /\.shell\{min-width:0\}/);
});
