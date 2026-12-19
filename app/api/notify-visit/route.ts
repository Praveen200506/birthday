import { after, NextRequest, NextResponse } from "next/server";
import { SITE_SESSION_COOKIE, verifySiteSession } from "@/lib/siteAuth";
import { checkRateLimit } from "@/lib/blogAuth";
import { getClientIp, sameOrigin } from "@/lib/requestSecurity";
import { sendVisitorNotification } from "@/lib/visitorNotifier";

const VISITOR_COOKIE = "visitor_session_notified";

function safeDecodeHeader(value: string | null): string | null {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req.headers)) return NextResponse.json({ success: false }, { status: 403 });
  if (!verifySiteSession(req.cookies.get(SITE_SESSION_COOKIE)?.value)) return NextResponse.json({ success: false }, { status: 401 });
  const ip = getClientIp(req.headers);
  if (!checkRateLimit("visitor:" + ip, 3, 30 * 60 * 1000).allowed) return NextResponse.json({ success: true });
  try {
    const alreadyNotified = req.cookies.get(VISITOR_COOKIE)?.value;

    // Read payload if provided
    let page = "/";
    let referrer = "";
    try {
      const body = await req.json();
      page = typeof body?.page === "string" ? body.page.slice(0, 200).replace(/[\r\n]/g, "") : "/";
      // Retain only the origin, not potentially sensitive referrer paths or queries.
      try { referrer = typeof body?.referrer === "string" ? new URL(body.referrer).origin : ""; } catch { referrer = ""; }
    } catch {
      // Ignored if empty body
    }

    const response = NextResponse.json({ success: true });

    // Deduplicate: Send email only if not notified in current session/cooldown window
    if (!alreadyNotified) {
      // Set deduplication cookie (30 minutes)
      response.cookies.set(VISITOR_COOKIE, "true", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 60, // 30 minutes
        path: "/",
      });

      // Extract minimal privacy-conscious metadata from headers
      const userAgent = req.headers.get("user-agent") || "";
      const ipCountry = req.headers.get("x-vercel-ip-country") || req.headers.get("cf-ipcountry") || null;
      const ipRegion = safeDecodeHeader(req.headers.get("x-vercel-ip-country-region"));
      const ipCity = safeDecodeHeader(req.headers.get("x-vercel-ip-city"));

      // Asynchronously trigger notification without blocking
      after(() => sendVisitorNotification({
        page,
        referrer,
        userAgent,
        ipCountry,
        ipRegion,
        ipCity,
      }));
    }

    return response;
  } catch (error) {
    console.error("Notify visit route error:", error);
    return NextResponse.json({ success: false }, { status: 200 }); // Return 200 so visitor is never disturbed
  }
}
