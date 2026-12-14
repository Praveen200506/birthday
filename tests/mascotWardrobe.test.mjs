import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import { mascotOutfits, resolveMascot, getOutfitPose } from "../lib/mascotWardrobe.ts";
import { petAnimations } from "../lib/mascotAnimation.ts";

test("classic remains the default and all five outfits are selectable", () => {
  assert.equal(mascotOutfits.length, 5);
  assert.equal(new Set(mascotOutfits.map(outfit => outfit.id)).size, 5);
  for (const outfit of mascotOutfits) assert.equal(resolveMascot(outfit.id), outfit.id);
  for (const bad of [undefined, null, "", "unknown", "../pet"]) assert.equal(resolveMascot(bad), "classic");
  assert.equal(mascotOutfits[0].src, null);
});

test("all four approved WebP cutouts are present, byte-identical and compact", () => {
  const hashes = {
    cherry: "bf2aeae0fe523ec8da9f2ff1d6f8108caf247fea",
    marigold: "d0e7e4a0324a57bae1e5705e184caf19172a8c2b",
    lavender: "986fd2fde6f5a76e0c24809b2252096fc86234d2",
    velvet: "40393f2954a46f1acf426c47e44dbd16104b82d4",
  };
  for (const outfit of mascotOutfits.slice(1)) {
    const data = readFileSync(new URL("../public" + outfit.src, import.meta.url));
    assert.equal(data.toString("ascii",0,4), "RIFF");
    assert.equal(data.toString("ascii",8,12), "WEBP");
    assert.ok(data.length < 10000);
    const hash = createHash("sha1").update("blob " + data.length + "\0").update(data).digest("hex");
    assert.equal(hash, hashes[outfit.id]);
  }
});

test("every controller state has a valid bounded alternative pose", () => {
  for (const state of Object.keys(petAnimations)) {
    for (let time = 0; time <= 18000; time += 25) {
      const p = getOutfitPose(state, time);
      for (const value of Object.values(p)) assert.ok(Number.isFinite(value), state);
      assert.ok(p.scaleX > 0 && p.scaleY > 0 && p.lift >= 0, state);
      // Largest cutout is 99x160. Check the entire transformed rectangle.
      const width = 190 * 99 / 160 * p.scaleX;
      const height = 190 * p.scaleY;
      const h = Math.abs(Math.sin(p.angle)) * width + Math.abs(Math.cos(p.angle)) * height;
      const w = Math.abs(Math.cos(p.angle)) * width + Math.abs(Math.sin(p.angle)) * height;
      assert.ok(w <= 244 && 234 - p.lift - h >= 4 && 234 - p.lift <= 250, state + " clipping");
    }
    assert.deepEqual(getOutfitPose(state, 0, true), getOutfitPose(state, 9999, true), state + " reduced motion");
  }
  assert.ok(getOutfitPose("jumping",425).lift > 20);
  assert.ok(Math.abs(getOutfitPose("jumping",1000).lift) < 1e-9);
  assert.equal(getOutfitPose("sitting",2000).scaleY,.78);
  assert.ok(Math.abs(getOutfitPose("sleeping",2000).angle) > 1.4);
  assert.equal(getOutfitPose("waking",2000).angle,0);
  assert.equal(getOutfitPose("rising",2000).scaleY,1);
});
