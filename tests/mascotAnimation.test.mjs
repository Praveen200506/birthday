import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getPetFrame, petAnimations } from "../lib/mascotAnimation.ts";

const frameId = (frame) => `${frame.row}:${frame.column}`;

test("walking, running, and waving show full frame sequences and loop", () => {
  for (const [state, cycle] of [
    ["walking", 660],
    ["running", 450],
  ]) {
    const frames = new Set();
    for (let time = 0; time < cycle; time += 15) frames.add(frameId(getPetFrame(state, time)));
    assert.equal(frames.size, 6);
    assert.equal(frameId(getPetFrame(state, cycle)), frameId(getPetFrame(state, 0)));
  }

  const waveFrames = new Set();
  for (let time = 0; time < 900; time += 25) waveFrames.add(frameId(getPetFrame("waving", time)));
  assert.equal(waveFrames.size, 6);
  assert.equal(getPetFrame("waving", 0).row, 5);
});

test("sitting and sleeping finish their transitions and stay at rest", () => {
  assert.equal(getPetFrame("sitting", 0).column, 0);
  assert.equal(getPetFrame("sleeping", 0).row, 2);
  for (let time = 6000; time < 20000; time += 100) {
    assert.equal(getPetFrame("sitting", time).row, 2);
    assert.ok(getPetFrame("sitting", time).column >= 4);
    assert.equal(getPetFrame("sleeping", time).row, 3);
    assert.ok(getPetFrame("sleeping", time).column >= 4);
  }
});

test("jump lands, wake returns to standing, and reduced motion stays still", () => {
  assert.equal(frameId(getPetFrame("jumping", 5000)), "1:0");
  assert.equal(frameId(getPetFrame("waking", 5000)), "2:0");
  for (const state of Object.keys(petAnimations)) {
    assert.equal(frameId(getPetFrame(state, 0, true)), frameId(getPetFrame(state, 10000, true)));
  }
});

test("all 48 complete frames fit inside the drawing area with a safe margin", () => {
  const sheets = JSON.parse(readFileSync(new URL("../data/mascotFrames.json", import.meta.url)));
  let count = 0;
  for (const sheet of Object.values(sheets)) {
    for (const row of sheet.rows) {
      for (const bounds of row.frames) {
        const scale = 200 / sheet.referenceHeight;
        const left = (256 - bounds.width * scale) / 2;
        const top = 234 - (row.baseline - bounds.y) * scale;
        assert.ok(left >= 6 && left + bounds.width * scale <= 250, "horizontal frame clipping");
        assert.ok(top >= 6 && top + bounds.height * scale <= 250, "vertical frame clipping");
        count++;
      }
    }
  }
  assert.equal(count, 48);
});
