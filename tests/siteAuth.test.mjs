import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import test from "node:test";
import { createSiteSession, verifySiteSession, verifySiteAccess, isSiteAuthConfigured, SITE_SESSION_SECONDS } from "../lib/siteAuth.ts";

test("site access fails closed without config, accepts configured code only, and validates token integrity and expiry", () => {
  const previousHash = process.env.SITE_ACCESS_HASH;
  const previousSecret = process.env.SITE_SESSION_SECRET;
  try {
    delete process.env.SITE_ACCESS_HASH;
    delete process.env.SITE_SESSION_SECRET;
    assert.equal(isSiteAuthConfigured(), false);
    assert.equal(verifySiteSession("fake"), false);
    assert.throws(() => createSiteSession());
    const salt = randomBytes(16);
    const code = "test-only-access-code";
    process.env.SITE_ACCESS_HASH = salt.toString("hex") + ":" + scryptSync(code, salt, 64).toString("hex");
    process.env.SITE_SESSION_SECRET = randomBytes(32).toString("hex");
    assert.equal(verifySiteAccess(code), true);
    assert.equal(verifySiteAccess("incorrect"), false);
    const now = 1700000000000;
    const token = createSiteSession(now);
    assert.equal(verifySiteSession(token, now), true);
    assert.equal(verifySiteSession(token + ".extra", now), false);
    assert.equal(verifySiteSession(token.slice(0, -1) + (token.endsWith("A") ? "B" : "A"), now), false);
    assert.equal(verifySiteSession(token, now + SITE_SESSION_SECONDS * 1000), false);
    process.env.SITE_SESSION_SECRET = randomBytes(32).toString("hex");
    assert.equal(verifySiteSession(token, now), false);
  } finally {
    if (previousHash === undefined) delete process.env.SITE_ACCESS_HASH; else process.env.SITE_ACCESS_HASH = previousHash;
    if (previousSecret === undefined) delete process.env.SITE_SESSION_SECRET; else process.env.SITE_SESSION_SECRET = previousSecret;
  }
});
