import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { resolveTheme, themes } from "../lib/keepsakeTheme.ts";
function luminance(hex) {
  return hex.slice(1).match(/../g).map(x => Number.parseInt(x,16)/255)
    .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4)
    .reduce((a,x,i) => a+x*[.2126,.7152,.0722][i],0);
}
test("valid theme IDs and fallback", () => {
  assert.equal(new Set(themes.map(t => t.id)).size,4);
  for (const theme of themes) assert.equal(resolveTheme(theme.id),theme.id);
  assert.equal(resolveTheme("midnight"),"velvet");
  assert.equal(resolveTheme("botanical"),"marigold");
  assert.equal(resolveTheme("rose"),"cherry");
  assert.equal(resolveTheme("cobalt"),"amethyst");
  assert.equal(resolveTheme("lagoon"),"marigold");
  for (const value of [null,undefined,"","invalid","ROSE"]) assert.equal(resolveTheme(value),"cherry");
});
test("semantic text pairs meet 4.5:1 contrast", () => {
  const css = readFileSync(new URL("../app/keepsake-design.css", import.meta.url),"utf8");
  for (const {id} of themes) {
    const block = css.split('html[data-theme="' + id + '"] {')[1]?.split("}")[0];
    assert.ok(block,id);
    const colors = Object.fromEntries([...block.matchAll(/--ks-([a-z]+):\s*(#[a-f0-9]{6});/g)].map(m => [m[1],m[2]]));
    for (const [a,b] of [["ink","canvas"],["ink","surface"],["ink","tint"],["muted","canvas"],["muted","surface"],["muted","tint"],["accent","canvas"],["accent","surface"],["accent","tint"],["on","accent"],["on","hover"],["deeptext","deep"],["ink","art"],["signaturetext","signature"],["finalaccent","deep"],["gold","canvas"],["gold","tint"]]) {
      assert.ok(colors[a] && colors[b], id + ": missing token");
      const x=luminance(colors[a]),y=luminance(colors[b]);
      assert.ok((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5,id+": "+a+"/"+b);
    }
  }
});
