import assert from "node:assert/strict";
import test from "node:test";
import { renderSignature, sanitizeHtml, starterById } from "../dist/signops-designer.mjs";

const XSS = [
  `<script>alert(1)</script>`,
  `<img src="https://evil.example/x.png" onerror="alert(1)" />`,
  `<a href="javascript:alert(1)">x</a>`,
  `<a href="https://ok.example" onclick="alert(1)">x</a>`,
  `<table><tr><td style="background:url(javascript:alert(1))">x</td></tr></table>`,
  `<iframe src="https://evil.example"></iframe>`,
  `<svg onload="alert(1)"></svg>`,
  `<a href="data:text/html,alert(1)">x</a>`,
];

test("sanitizer strips script tags, handlers, and unsafe URLs", () => {
  for (const payload of XSS) {
    const clean = sanitizeHtml(payload);
    assert.doesNotMatch(clean, /<script/i);
    assert.doesNotMatch(clean, /onerror/i);
    assert.doesNotMatch(clean, /onclick/i);
    assert.doesNotMatch(clean, /javascript:/i);
    assert.doesNotMatch(clean, /<iframe/i);
    assert.doesNotMatch(clean, /<svg/i);
    assert.doesNotMatch(clean, /data:text\/html/i);
  }
});

test("sanitizer keeps a short social icon label and drops markup in that label", () => {
  const kept = sanitizeHtml('<a href="https://brightharbor.example/" aria-label="LinkedIn">in</a>');
  assert.match(kept, /aria-label="LinkedIn"/);
  assert.equal(
    sanitizeHtml('<a href="https://brightharbor.example/" aria-label="LinkedIn!">in</a>'),
    '<a href="https://brightharbor.example/">in</a>',
  );
});

test("sanitizer keeps a same-origin sample logo and drops parent paths", () => {
  const kept = sanitizeHtml('<img src="./assets/logo.svg" alt="Bright Harbor" />');
  assert.match(kept, /src="\.\/assets\/logo\.svg"/);
  assert.equal(sanitizeHtml('<img src="./../secret.svg" alt="x" />'), "<img alt=\"x\" />");
  assert.equal(sanitizeHtml('<img src="//evil.example/x.svg" alt="x" />'), "<img alt=\"x\" />");
});

test("sanitizer keeps safe signature markup", () => {
  const clean = sanitizeHtml(
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="color:#11181C;font-size:13px"><a href="https://brightharbor.example" target="_blank" rel="noopener noreferrer">Site</a></td></tr></table>`,
  );
  assert.match(clean, /<table/);
  assert.match(clean, /https:\/\/brightharbor.example/);
  assert.match(clean, /Site/);
});

test("renderer output stays free of injected markup from token values", () => {
  const person = {
    display_name: `<img src=x onerror=alert(1)>`,
    first_name: "X",
    last_name: "Y",
    job_title: "Title",
    email: "x@brightharbor.example",
    phone: "",
    mobile: "",
    department: "",
    office: "",
    company: "Bright Harbor",
    photo_url: "javascript:alert(1)",
    linkedin_url: "",
    x_url: "",
    github_url: "",
    website_url: "https://brightharbor.example",
    id: "x",
  };
  const { html } = renderSignature({ document: starterById("classic"), person });
  assert.doesNotMatch(html, /<img src=x/i);
  assert.doesNotMatch(html, /<img[^>]*onerror/i);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /&amp;lt;img/);
});
