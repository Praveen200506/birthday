import { NextRequest, NextResponse } from "next/server";
import { SITE_SESSION_COOKIE, verifySiteSession } from "@/lib/siteAuth";

// Public static files are not private storage. Keep personal assets out of public/ and public buckets.
export function proxy(req: NextRequest) {
  const authorized = verifySiteSession(req.cookies.get(SITE_SESSION_COOKIE)?.value);
  if (!authorized) {
    if (req.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ success: false, message: "Website authentication required." }, {
        status: 401, headers: { "Cache-Control": "private, no-store" },
      });
    }
    const url = req.nextUrl.clone();
    url.pathname = "/unlock";
    url.search =
      req.nextUrl.pathname === "/" && req.nextUrl.search === ""
        ? ""
        : "?next=" + encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search);
    const response = NextResponse.redirect(url);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/", "/letter/:path*", "/memories/:path*", "/surprise/:path*", "/blog/:path*",
    "/api/memories/:path*", "/api/blog/:path*", "/api/notify-visit"],
};
