import { NextRequest, NextResponse } from "next/server";
import { SITE_SESSION_COOKIE, verifySiteSession } from "@/lib/siteAuth";
import { randomUUID } from "node:crypto";
import { checkRateLimit } from "@/lib/blogAuth";
import { isDatabaseConfigured } from "@/lib/db";
import {
  createMemoryStorageClient,
  getMemoryStorageConfig,
  MAX_MEMORY_IMAGE_BYTES,
  MEMORY_IMAGE_TYPES,
} from "@/lib/memoryStorage";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!verifySiteSession(request.cookies.get(SITE_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: "Website authentication required." }, { status: 401 });
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
  if (origin) {
    try {
      if (!host || new URL(origin).host.toLowerCase() !== host.toLowerCase()) {
        return NextResponse.json({ success: false, message: "Upload from this website only." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ success: false, message: "Invalid request origin." }, { status: 403 });
    }
  }

  const ip = (request.headers.get("x-vercel-forwarded-for") || request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown").split(",")[0].trim();
  const limit = checkRateLimit("public-memory-upload:" + ip.slice(0, 120), 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ success: false, message: "Too many upload attempts. Please try again in a few minutes." }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "DATABASE_URL is not configured on the server." },
      { status: 503 },
    );
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for browser uploads.",
      },
      { status: 503 },
    );
  }

  const storageConfig = getMemoryStorageConfig();
  const storage = createMemoryStorageClient();
  if (!storageConfig || !storage) {
    return NextResponse.json(
      {
        success: false,
        message: "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server to enable secure image uploads.",
      },
      { status: 503 },
    );
  }

  let body: { contentType?: unknown; size?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  const contentType = typeof body.contentType === "string" ? body.contentType : "";
  const size = typeof body.size === "number" ? body.size : 0;
  const extension = MEMORY_IMAGE_TYPES[contentType];

  if (!extension) {
    return NextResponse.json(
      { success: false, message: "Only JPG, PNG, WebP, and GIF images are accepted." },
      { status: 400 },
    );
  }

  if (!Number.isInteger(size) || size <= 0 || size > MAX_MEMORY_IMAGE_BYTES) {
    return NextResponse.json(
      { success: false, message: "The image must be larger than 0 bytes and no more than 15 MB." },
      { status: 413 },
    );
  }

  const storagePath = "memories/" + randomUUID() + "." + extension;

  try {
    const { data, error } = await storage.storage
      .from(storageConfig.bucket)
      .createSignedUploadUrl(storagePath, { upsert: false });

    if (error || !data?.token) {
      console.error("Failed to create signed memory upload URL:", error?.message);
      return NextResponse.json(
        { success: false, message: "Supabase could not prepare the upload. Check that the bucket exists." },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      bucket: storageConfig.bucket,
      path: storagePath,
      token: data.token,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || storageConfig.url,
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
    });
  } catch (error) {
    console.error("Unexpected signed memory upload error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to prepare a Supabase upload." },
      { status: 502 },
    );
  }
}
