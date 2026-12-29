import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.SIGNOPS_URL ?? "http://127.0.0.1:4173";

async function drag(page, source, target) {
  await source.dragTo(target);
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("dialog", (dialog) => dialog.accept());

try {
  await page.goto(`${base}/#/signatures`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "New Signature" }).click();
  await page.getByRole("button", { name: "Use layout" }).nth(1).click();
  await page.getByRole("button", { name: "Text", exact: true }).click();
  const editor = page.locator(".sod-inline");
  await editor.waitFor();
  await editor.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("Hello world");
  assert.equal((await editor.textContent())?.trim(), "Hello world");
  await page.getByRole("button", { name: "contact block" }).click();
  await page.getByRole("button", { name: "text block" }).last().click();
  assert.equal((await page.locator(".sod-inline").textContent())?.trim(), "Hello world");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("status").filter({ hasText: "Saved" }).waitFor();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByText("Hello world").first().waitFor();
  await page.getByRole("button", { name: "Edit Signature" }).first().click();
  await page.getByText("Hello world").first().waitFor();

  const beforeCols = await page.locator(".sod-layout-col").count();
  const contact = page.locator("[aria-label='contact block']").first();
  const column = page.locator(".sod-layout-col").first();
  await contact.dragTo(column);
  const photoColumnBlocks = await page.locator(".sod-layout-col").first().locator("[data-block]").count();
  assert.ok(photoColumnBlocks >= 2, "contact should land in the existing photo column");
  const beside = page.locator(".sod-beside.right").first();
  await page.locator("[aria-label='text block']").first().dragTo(beside);
  const afterCols = await page.locator(".sod-layout-col").count();
  assert.ok(afterCols > beforeCols, "dropping beside a block should create another column");

  await page.screenshot({ path: "qa-smoke-designer.png", fullPage: true });
  console.log("smoke ok");
} finally {
  await browser.close();
}
