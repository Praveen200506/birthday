import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const SITE_SESSION_COOKIE = "birthday_site_session";
export const SITE_SESSION_SECONDS = 60 * 60 * 24;

function config() {
  const hash = process.env.SITE_ACCESS_HASH?.trim() || "";
  const secret = process.env.SITE_SESSION_SECRET?.trim() || "";
  return /^[a-f0-9]{32}:[a-f0-9]{128}$/i.test(hash) && secret.length >= 32
    ? { hash, secret } : null;
}

export function isSiteAuthConfigured() {
  return config() !== null;
}

export function verifySiteAccess(code: string): boolean {
  const settings = config();
  if (!settings || typeof code !== "string" || code.length < 4 || code.length > 128) return false;
  const [salt, expected] = settings.hash.split(":");
  const actual = scryptSync(code, Buffer.from(salt, "hex"), 64);
  return timingSafeEqual(actual, Buffer.from(expected, "hex"));
}

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update("birthday-site:v1:" + payload).digest("base64url");
}

export function createSiteSession(now = Date.now()): string {
  const settings = config();
  if (!settings) throw new Error("Website authentication is not configured.");
  const payload = Buffer.from(JSON.stringify({
    exp: now + SITE_SESSION_SECONDS * 1000,
    nonce: randomBytes(16).toString("hex"),
  })).toString("base64url");
  return payload + "." + sign(payload, settings.secret);
}

export function verifySiteSession(token?: string | null, now = Date.now()): boolean {
  const settings = config();
  if (!settings || !token || token.length > 512) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  try {
    const actual = Buffer.from(signature);
    const expected = Buffer.from(sign(payload, settings.secret));
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return Number.isSafeInteger(data.exp) && data.exp > now &&
      typeof data.nonce === "string" && /^[a-f0-9]{32}$/.test(data.nonce);
  } catch {
    return false;
  }
}
