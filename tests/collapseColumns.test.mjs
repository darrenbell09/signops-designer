import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  renderSignature,
  starterById,
} from "../dist/signops-designer.mjs";

const PHOTO = "https://brightharbor.example/nia.png";

for (const id of ["classic", "rail"]) {
  test(`${id}: empty photo column collapses; photo present keeps it`, () => {
    const absent = renderSignature({
      document: starterById(id),
      person: { ...SAMPLE_PERSON, photo_url: "" },
      brand: SAMPLE_BRAND,
    }).html;
    const present = renderSignature({
      document: starterById(id),
      person: { ...SAMPLE_PERSON, photo_url: PHOTO },
      brand: SAMPLE_BRAND,
    }).html;

    assert.doesNotMatch(absent, />NV</);
    assert.doesNotMatch(absent, new RegExp(PHOTO.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(absent, /Nia Voss/);
    // No spacer gap cell left behind when the only other column was the photo.
    if (id === "rail") {
      assert.doesNotMatch(absent, /width="16" style="width:16px;font-size:0/);
      assert.match(absent, /width="560"/);
    }

    assert.match(present, /nia\.png/);
    assert.match(present, /Nia Voss/);
    if (id === "rail") assert.match(present, /width="16" style="width:16px;font-size:0/);
  });
}

test("classic: empty logo is omitted from its row", () => {
  const { html } = renderSignature({
    document: starterById("classic"),
    person: SAMPLE_PERSON,
    brand: { ...SAMPLE_BRAND, logoUrl: "" },
  });
  assert.doesNotMatch(html, /logo\.svg/);
  assert.doesNotMatch(html, /mediaPlaceholder|dashed/);
  assert.match(html, /Nia Voss/);
});
