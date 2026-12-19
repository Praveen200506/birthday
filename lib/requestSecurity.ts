export function sameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host")?.split(",")[0]?.trim() || headers.get("host");
  try {
    return Boolean(origin && host && new URL(origin).host.toLowerCase() === host.toLowerCase());
  } catch {
    return false;
  }
}

export function getClientIp(headers: Headers): string {
  const raw =
    headers.get("x-vercel-forwarded-for") ||
    headers.get("x-forwarded-for") ||
    headers.get("x-real-ip") ||
    "unknown";
  return raw.split(",")[0].trim().slice(0, 120) || "unknown";
}

const ASCII_CONTROL_CHARS = /[\x00-\x1f\x7f]/;
const UNLOCK_ROUTE_RE = /^\/unlock(?:[/?#]|$)/i;

export function getSafeRedirectPath(value?: string | null): string {
  if (!value || ASCII_CONTROL_CHARS.test(value) || value.includes("\\")) return "/";
  if (!/^\/(?![/\\])/.test(value)) return "/";
  if (UNLOCK_ROUTE_RE.test(value)) return "/";
  try {
    const parsed = new URL(value, "https://same-origin.invalid");
    if (parsed.origin !== "https://same-origin.invalid") return "/";
    const normalized = parsed.pathname + parsed.search + parsed.hash;
    if (!/^\/(?![/\\])/.test(normalized) || UNLOCK_ROUTE_RE.test(parsed.pathname)) return "/";
    return normalized;
  } catch {
    return "/";
  }
}
