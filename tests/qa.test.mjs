import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  loadDocument,
  renderSignature,
  saveDocument,
  setRowPreset,
  shiftBlockColumn,
  starterById,
} from "../dist/signops-designer.mjs";
import { campaignStatus, channelMatches, testerInputError } from "../demo/testerLogic.ts";
import { shortcutLabel } from "../src/editor/platform.ts";
import { commitEdit, createEditSession, draftEdit } from "../src/editor/editing.ts";

const mountSource = readFileSync(new URL("../src/editor/mount.ts", import.meta.url), "utf8");
const canvasSource = readFileSync(new URL("../src/editor/canvas.ts", import.meta.url), "utf8");

test("saved signature round-trips edited text", () => {
  const doc = starterById("classic");
  const block = doc.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.type === "text");
  assert.ok(block && block.type === "text");
  block.content = "Hello world";
  const reopened = loadDocument(JSON.parse(saveDocument(doc)));
  const savedBlock = reopened.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.id === block.id);
  assert.equal(savedBlock && savedBlock.type === "text" ? savedBlock.content : "", "Hello world");
  const { html } = renderSignature({ document: reopened, person: SAMPLE_PERSON, brand: SAMPLE_BRAND });
  assert.match(html, /Hello world/);
});

test("inline editing drafts text without requiring a remount contract", () => {
  const doc = starterById("classic");
  const block = doc.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.type === "text");
  assert.ok(block && block.type === "text");
  const session = createEditSession();
  const drafted = draftEdit(session, doc, "newMessage", block.id, "Hello world");
  const edited = drafted.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.id === block.id);
  assert.equal(edited && edited.type === "text" ? edited.content : "", "Hello world");
  const committed = commitEdit(session, drafted);
  assert.equal(committed.changed, true);
  assert.match(canvasSource, /addEventListener\("input", publish\)/);
  assert.match(canvasSource, /commitText\(block\.id/);
  assert.doesNotMatch(mountSource, /if \(inline\) inline\.focus\(\);\s*else if \(selectedId\)/);
  assert.match(mountSource, /if \(focusInline\)/);
});

test("column right removes a column left empty by the move", () => {
  const doc = starterById("classic");
  const photo = doc.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((block) => block.type === "photo");
  assert.ok(photo);
  const moved = shiftBlockColumn(doc.newMessage, photo.id, 1);
  const row = moved.find((item) => item.columns.some((column) => column.blocks.some((block) => block.id === photo.id)));
  assert.ok(row);
  assert.equal(row.columns.every((column) => column.blocks.length > 0), true);
});

test("1:1 preset distributes blocks across the new columns", () => {
  const doc = starterById("minimal");
  const row = doc.newMessage.find((item) => item.columns[0] && item.columns[0].blocks.length >= 2) ?? doc.newMessage[0];
  assert.ok(row);
  const next = setRowPreset(doc.newMessage, row.id, "1:1");
  const updated = next.find((item) => item.id === row.id);
  assert.ok(updated);
  assert.equal(updated.columns.length, 2);
  assert.equal(updated.columns.every((column) => column.blocks.length > 0), true);
});

test("dark preview lightens the name and keeps tiled brand icons", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    appearance: "dark",
  });
  assert.match(html, /color:#B8C7C2/i);
  assert.match(html, /assets\/social\/brand\/website\.png/);
  assert.doesNotMatch(html, /assets\/social\/white\/website\.png/);
});

test("inline contact fields stay separated", () => {
  const { html } = renderSignature({
    document: starterById("promo"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /\+1 555 0100/);
  assert.match(html, /\u00a0·\u00a0|\+1 555 0100/);
  assert.doesNotMatch(html, /0100\+1 555/);
});

test("tester rejects empty or invalid addresses and respects channel", () => {
  assert.equal(testerInputError("", "partner@external.example"), "Enter both a sender and a recipient.");
  assert.equal(testerInputError("maya", "partner@external.example"), "Enter a valid email address for From and To.");
  assert.equal(testerInputError("nia.voss@brightharbor.example", "partner@external.example"), "");
  assert.equal(channelMatches("Server-side · Microsoft 365", "server"), true);
  assert.equal(channelMatches("Server-side · Microsoft 365", "client"), false);
  assert.equal(channelMatches("Client-side · Microsoft 365", "client"), true);
});

test("a campaign that ended in March is no longer live", () => {
  assert.equal(campaignStatus("1 Jan 2026 – 31 Mar 2026", new Date("2026-12-29T12:00:00Z")), "Ended");
  assert.equal(campaignStatus("1 Jan 2026 – 31 Mar 2026", new Date("2026-02-01T12:00:00Z")), "Live");
});

test("shortcut hints use Ctrl away from Apple platforms", () => {
  assert.equal(shortcutLabel("S", "Linux x86_64"), "Ctrl+S");
  assert.equal(shortcutLabel("Z", "Win32"), "Ctrl+Z");
  assert.equal(shortcutLabel("S", "MacIntel"), "⌘S");
  assert.equal(shortcutLabel("redo", "Linux x86_64"), "Ctrl+Shift+Z");
});
