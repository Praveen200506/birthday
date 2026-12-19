import assert from "node:assert/strict";
import test from "node:test";
import { getMascotOutfit, mascotOutfits, resolveMascot } from "../lib/mascotWardrobe.ts";

test("classic remains the default and all five outfits are selectable", () => {
  assert.equal(mascotOutfits.length, 5);
  assert.equal(new Set(mascotOutfits.map((outfit) => outfit.id)).size, 5);
  for (const outfit of mascotOutfits) {
    assert.equal(resolveMascot(outfit.id), outfit.id);
    assert.equal(getMascotOutfit(outfit.id).id, outfit.id);
  }
  for (const bad of [undefined, null, "", "unknown", "../pet"]) {
    assert.equal(resolveMascot(bad), "classic");
  }
});
