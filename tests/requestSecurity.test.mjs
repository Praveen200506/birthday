import assert from "node:assert/strict";
import test from "node:test";
import { getClientIp, getSafeRedirectPath, sameOrigin } from "../lib/requestSecurity.ts";

test("sameOrigin accepts matching host and rejects cross-origin or missing origin", () => {
  assert.equal(sameOrigin(new Headers({ origin: "https://app.test", host: "app.test" })), true);
  assert.equal(sameOrigin(new Headers({ origin: "https://evil.test", host: "app.test" })), false);
  assert.equal(sameOrigin(new Headers({ host: "app.test" })), false);
  assert.equal(sameOrigin(new Headers({ origin: "https://app.test", "x-forwarded-host": "app.test, proxy" })), true);
  assert.equal(sameOrigin(new Headers({ origin: "not-a-url", host: "app.test" })), false);
});

test("getClientIp prefers x-vercel-forwarded-for and trims first entry", () => {
  assert.equal(getClientIp(new Headers({ "x-vercel-forwarded-for": "1.2.3.4, 5.6.7.8", "x-forwarded-for": "9.9.9.9" })), "1.2.3.4");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "2.3.4.5, 6.7.8.9" })), "2.3.4.5");
  assert.equal(getClientIp(new Headers({ "x-real-ip": "3.4.5.6" })), "3.4.5.6");
  assert.equal(getClientIp(new Headers()), "unknown");
});

test("getSafeRedirectPath allows relative app routes only", () => {
  assert.equal(getSafeRedirectPath("/letter"), "/letter");
  assert.equal(getSafeRedirectPath("/blog/my-post?tab=1"), "/blog/my-post?tab=1");
  assert.equal(getSafeRedirectPath("//evil.com"), "/");
  assert.equal(getSafeRedirectPath("/\\evil.com"), "/");
  assert.equal(getSafeRedirectPath("/\t/evil.com"), "/");
  assert.equal(getSafeRedirectPath("/\n/evil.com"), "/");
  assert.equal(getSafeRedirectPath("/\r/evil.com"), "/");
  assert.equal(getSafeRedirectPath("/\t\\evil.com"), "/");
  assert.equal(getSafeRedirectPath("https://evil.com"), "/");
  assert.equal(getSafeRedirectPath("/unlock"), "/");
  assert.equal(getSafeRedirectPath("/unlock/"), "/");
  assert.equal(getSafeRedirectPath("/unlock/foo"), "/");
  assert.equal(getSafeRedirectPath("/unlock#x"), "/");
  assert.equal(getSafeRedirectPath("/unlock?next=/letter"), "/");
  assert.equal(getSafeRedirectPath(null), "/");
});
