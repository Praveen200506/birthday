import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/blogAuth";
import { createSiteSession, isSiteAuthConfigured, SITE_SESSION_COOKIE, SITE_SESSION_SECONDS, verifySiteAccess } from "@/lib/siteAuth";

export const runtime = "nodejs";

function json(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status, headers: { "Cache-Control": "no-store" } });
}

function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || req.headers.get("host");
  try { return !!origin && !!host && new URL(origin).host === host; }
  catch { return false; }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json("Open this page on the birthday website.", 403);
  if (!isSiteAuthConfigured()) return json("Access is temporarily unavailable. Please contact the site owner.", 503);
  const ip = (req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim().slice(0, 120);
  if (!checkRateLimit("site-access:" + ip, 5, 10 * 60 * 1000).allowed) {
    return json("Too many attempts. Try again later.", 429);
  }
  let body: unknown;
  try { body = await req.json(); } catch { return json("Invalid request.", 400); }
  const code = body && typeof body === "object" && "code" in body ? body.code : null;
  if (typeof code !== "string" || !verifySiteAccess(code)) return json("That access code did not match. Try again.", 401);
  const response = NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SITE_SESSION_COOKIE, createSiteSession(), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict",
    path: "/", maxAge: SITE_SESSION_SECONDS,
  });
  return response;
}

export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return json("Invalid request origin.", 403);
  const response = NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  for (const name of [SITE_SESSION_COOKIE, "blog_session", "blog_admin_session"]) {
    response.cookies.set(name, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  }
  return response;
}
