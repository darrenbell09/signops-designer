import assert from "node:assert/strict";
import test from "node:test";
import { artboardHeight, fitScale, previewScale } from "../src/editor/fitPreview.ts";

test("preview scale stays 1 when the signature already fits", () => {
  assert.equal(previewScale(360, 320), 1);
});

test("preview scale shrinks a signature to the frame width", () => {
  assert.equal(previewScale(248, 320), 248 / 320);
});

test("preview scale ignores an empty frame", () => {
  assert.equal(previewScale(0, 320), 1);
});

test("fit scale shrinks a narrow canvas and stays at email width on a laptop canvas", () => {
  assert.equal(fitScale(1168, 584), 1);
  assert.equal(fitScale(400, 584), 400 / 584);
});

test("fit scale enlarges the card on a large canvas and caps the scale", () => {
  assert.equal(fitScale(1600, 584), Math.min(1.75, 1600 / 584));
  assert.equal(fitScale(2400, 584), 1.75);
});

test("fit scale stays at 1 when the canvas size is unknown", () => {
  assert.equal(fitScale(0, 584), 1);
});

test("artboard height fills the canvas and grows with the viewport", () => {
  assert.equal(artboardHeight(620, 1), 620);
  assert.equal(artboardHeight(620, 1.25), Math.floor(620 / 1.25));
  assert.equal(artboardHeight(180, 1), 220);
  assert.ok(artboardHeight(700, 1) > artboardHeight(500, 1));
});

test("artboard height caps at about 1.6 times the signature or the viewport", () => {
  assert.equal(artboardHeight(1200, 1, 0, 280, 1400), Math.ceil(280 * 1.6));
  assert.equal(artboardHeight(1200, 1, 0, 900, 800), 800);
  assert.ok(artboardHeight(500, 1, 0, 280, 900) <= 500);
});
