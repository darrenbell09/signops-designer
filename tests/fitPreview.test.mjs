import assert from "node:assert/strict";
import test from "node:test";
import { previewScale } from "../src/editor/fitPreview.ts";

test("preview scale stays 1 when the signature already fits", () => {
  assert.equal(previewScale(360, 320), 1);
});

test("preview scale shrinks a signature to the frame width", () => {
  assert.equal(previewScale(248, 320), 248 / 320);
});

test("preview scale ignores an empty frame", () => {
  assert.equal(previewScale(0, 320), 1);
});
