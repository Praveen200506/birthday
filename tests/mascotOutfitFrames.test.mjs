import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { outfitAnimations, getOutfitFrame } from "../lib/mascotOutfitFrames.ts";

const states = [
  "idle",
  "walking",
  "running",
  "following",
  "curious",
  "jumping",
  "waving",
  "sitting",
  "sleeping",
  "waking",
  "rising",
  "dragging",
];

test("all 12 states cover valid frames, reduced motion is stable", () => {
  assert.deepEqual(Object.keys(outfitAnimations).sort(), states.sort());
  const seen = new Set();
  for (const state of states) {
    for (let t = 0; t < 20000; t += 17) {
      const f = getOutfitFrame(state, t);
      assert.ok(Number.isInteger(f) && f >= 0 && f < 12);
      seen.add(f);
      assert.equal(getOutfitFrame(state, t, true), getOutfitFrame(state, 0, true));
    }
  }
  assert.equal(seen.size, 12);
});

test("locomotion and waving loop, finite transitions settle on intended poses", () => {
  assert.equal(getOutfitFrame("walking", 0), 1);
  assert.equal(getOutfitFrame("walking", 160), 2);
  assert.equal(getOutfitFrame("walking", 320), 1);
  assert.equal(getOutfitFrame("waving", 0), 0);
  assert.equal(getOutfitFrame("waving", 150), 5);
  assert.equal(getOutfitFrame("jumping", 250), 7);
  assert.equal(getOutfitFrame("jumping", 9999), 0);
  assert.equal(getOutfitFrame("sitting", 9999), 8);
  assert.equal(getOutfitFrame("sleeping", 9999), 9);
  assert.equal(getOutfitFrame("waking", 9999), 0);
  assert.equal(getOutfitFrame("rising", 9999), 0);
});

test("all four new WebP sheets exist", () => {
  for (const outfit of ["cherry", "marigold", "lavender", "velvet"]) {
    const data = readFileSync(new URL("../public/pet/outfits/actions/" + outfit + ".webp", import.meta.url));
    assert.equal(data.toString("ascii", 0, 4), "RIFF");
    assert.equal(data.toString("ascii", 8, 12), "WEBP");
    assert.ok(data.length < 250000);
  }
});
