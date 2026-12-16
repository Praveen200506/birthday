import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function luminance(hex) {
  return hex
    .slice(1)
    .match(/../g)
    .map((x) => Number.parseInt(x, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
    .reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
}

test("lavender & blush palette tokens meet 4.5:1 WCAG AA contrast", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  const rootBlock = css.split(":root {")[1]?.split("}")[0];
  assert.ok(rootBlock, "Missing :root tokens in app/globals.css");

  const colors = Object.fromEntries(
    [...rootBlock.matchAll(/--ks-([a-z]+):\s*(#[a-f0-9]{6});/gi)].map((m) => [m[1], m[2]]),
  );

  const pairs = [
    ["ink", "canvas"],
    ["ink", "surface"],
    ["ink", "tint"],
    ["ink", "blush"],
    ["ink", "art"],
    ["muted", "canvas"],
    ["muted", "surface"],
    ["muted", "tint"],
    ["muted", "blush"],
    ["accent", "canvas"],
    ["accent", "surface"],
    ["accent", "tint"],
    ["accent", "blush"],
    ["lavender", "canvas"],
    ["lavender", "tint"],
    ["on", "accent"],
    ["on", "hover"],
    ["gold", "canvas"],
    ["gold", "tint"],
    ["deeptext", "deep"],
    ["deepmuted", "deep"],
    ["finalaccent", "deep"],
    ["goldglow", "deep"],
  ];

  for (const [fg, bg] of pairs) {
    assert.ok(colors[fg] && colors[bg], `Missing token for ${fg}/${bg}`);
    const l1 = luminance(colors[fg]);
    const l2 = luminance(colors[bg]);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    assert.ok(ratio >= 4.5, `${fg} on ${bg} contrast ${ratio.toFixed(2)} < 4.5`);
  }
});
