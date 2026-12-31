import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  renderSignature,
  starterById,
} from "../dist/signops-designer.mjs";

test("renderer emits table-based HTML and resolved tokens", () => {
  const { html, text } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    variant: "newMessage",
  });
  assert.match(html, /<table/);
  assert.match(html, /Nia Voss/);
  assert.match(html, /VP Engineering/);
  assert.doesNotMatch(html, /\{\{display_name\}\}/);
  assert.match(text, /Nia Voss/);
  assert.match(text, /nia\.voss@brightharbor\.example/);
});

test("reply variant uses the compact tree", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
    variant: "reply",
  });
  assert.match(html, /Nia Voss/);
  assert.doesNotMatch(html, /aria-label="LinkedIn"/);
});

test("empty contact fields collapse", () => {
  const person = { ...SAMPLE_PERSON, mobile: "", phone: "" };
  const { html } = renderSignature({
    document: starterById("classic"),
    person,
    brand: SAMPLE_BRAND,
  });
  assert.doesNotMatch(html, /\+1 555 0100/);
});

test("custom hex text colors render in signature HTML", () => {
  const doc = starterById("minimal");
  const block = doc.newMessage.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.type === "text");
  assert.ok(block && block.type === "text");
  block.style.color = "#C45C26";
  const { html } = renderSignature({
    document: doc,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /color:#C45C26/);
});

test("row background still paints in rendered signature HTML", () => {
  const doc = starterById("minimal");
  const row = doc.newMessage[0];
  assert.ok(row);
  row.background = "#F0F2F1";
  const { html } = renderSignature({
    document: doc,
    person: SAMPLE_PERSON,
    brand: SAMPLE_BRAND,
  });
  assert.match(html, /background:#F0F2F1/);
});
