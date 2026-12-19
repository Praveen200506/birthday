import assert from "node:assert/strict";
import test from "node:test";
import { getInitialPetPosition, getPetMenuPlacement } from "../lib/mascotLayout.ts";

test("places mascot in bottom-right corner safely below sticky nav", () => {
  const pos = getInitialPetPosition(1440, 900, 112, 160, 70);
  assert.equal(pos.x, 1308);
  assert.equal(pos.y, 718);
});

test("clamps mascot inside narrow mobile viewport below nav", () => {
  const pos = getInitialPetPosition(390, 844, 96, 140, 112);
  assert.ok(pos.x >= 10 && pos.x <= 390 - 96 - 10);
  assert.ok(pos.y >= 122 && pos.y <= 844 - 140 - 10);
});

test("never places mascot above nav even on very short viewports", () => {
  const pos = getInitialPetPosition(320, 220, 96, 140, 100);
  assert.equal(pos.x, 204);
  assert.equal(pos.y, 70);
});

test("places menu beside pet on 390px mobile when bottom-right leaves room on the left", () => {
  const rect = { left: 274, top: 662, right: 370, bottom: 822, width: 96, height: 160 };
  const placement = getPetMenuPlacement(rect, 390, 844);
  const absLeft = rect.left + placement.left;
  const absTop = rect.top + (placement.top ?? 0);
  assert.equal(placement.width, 216);
  assert.ok(absLeft >= 8);
  assert.ok(absLeft + placement.width <= rect.left - 10);
  assert.ok(absTop >= 8 && absTop + placement.maxHeight <= 844 - 8);
});

test("places menu above pet on 390px mobile when centered horizontally so it never overlaps", () => {
  const rect = { left: 147, top: 662, right: 243, bottom: 822, width: 96, height: 160 };
  const placement = getPetMenuPlacement(rect, 390, 844);
  const absLeft = rect.left + placement.left;
  assert.equal(placement.width, 216);
  assert.equal(placement.top, undefined);
  assert.equal(placement.bottom, rect.height + 10);
  assert.ok(absLeft >= 8 && absLeft + placement.width <= 390 - 8);
  assert.ok(rect.top - 10 - placement.maxHeight >= 8);
});

test("places menu below pet on 390px mobile when near top and centered", () => {
  const rect = { left: 147, top: 122, right: 243, bottom: 282, width: 96, height: 160 };
  const placement = getPetMenuPlacement(rect, 390, 844);
  const absLeft = rect.left + placement.left;
  assert.equal(placement.bottom, undefined);
  assert.equal(placement.top, rect.height + 10);
  assert.ok(absLeft >= 8 && absLeft + placement.width <= 390 - 8);
  assert.ok(rect.bottom + 10 + placement.maxHeight <= 844 - 8);
});

test("shrinks menu width on ultra-narrow viewports", () => {
  const rect = { left: 50, top: 400, right: 146, bottom: 560, width: 96, height: 160 };
  const placement = getPetMenuPlacement(rect, 200, 640);
  const absLeft = rect.left + placement.left;
  assert.equal(placement.width, 184);
  assert.equal(absLeft, 8);
  assert.ok(absLeft + placement.width <= 200 - 8);
});

test("clears full wider union rect (including overhanging dock) with gap on side placement", () => {
  // Simulates 96px pet at x=262..358 on 390px mobile with ~139px dock overhanging to 241..380
  const unionLeft = { left: 241, top: 662, right: 380, bottom: 824, width: 139, height: 162 };
  const leftPlacement = getPetMenuPlacement(unionLeft, 390, 844);
  const leftMenuX = unionLeft.left + leftPlacement.left;
  assert.equal(leftPlacement.width, 216);
  assert.ok(leftMenuX >= 8);
  assert.ok(unionLeft.left - (leftMenuX + leftPlacement.width) >= 10);

  // Simulates docked pet near left edge with dock overhanging to 10..149
  const unionRight = { left: 10, top: 400, right: 149, bottom: 562, width: 139, height: 162 };
  const rightPlacement = getPetMenuPlacement(unionRight, 390, 844);
  const rightMenuX = unionRight.left + rightPlacement.left;
  assert.ok(rightMenuX - unionRight.right >= 10);
  assert.ok(rightMenuX + rightPlacement.width <= 390 - 8);

  // Falls back above/below when dock overhang removes side room
  const tightUnion = { left: 223, top: 662, right: 362, bottom: 824, width: 139, height: 162 };
  const stackedPlacement = getPetMenuPlacement(tightUnion, 390, 844);
  assert.equal(stackedPlacement.top, undefined);
  assert.equal(stackedPlacement.bottom, tightUnion.height + 10);
});
