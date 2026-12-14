import { NextRequest, NextResponse } from "next/server";
import { SITE_SESSION_COOKIE, verifySiteSession } from "@/lib/siteAuth";
import { prisma, isDatabaseConfigured, withDbTimeout } from "@/lib/db";
import { checkRateLimit } from "@/lib/blogAuth";
import {
  createMemoryStorageClient,
  getMemoryStorageConfig,
  MAX_MEMORY_IMAGE_BYTES,
  MEMORY_IMAGE_TYPES,
} from "@/lib/memoryStorage";

export const runtime = "nodejs";

function checkPublicSubmission(request: NextRequest): NextResponse | null {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
  if (origin) {
    try {
      if (!host || new URL(origin).host.toLowerCase() !== host.toLowerCase()) {
        return NextResponse.json({ success: false, message: "Submit memories from this website only." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ success: false, message: "Invalid request origin." }, { status: 403 });
    }
  }
  const ip = (request.headers.get("x-vercel-forwarded-for") || request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown").split(",")[0].trim();
  const limit = checkRateLimit("public-memory:" + ip.slice(0, 120), 5, 10 * 60 * 1000);
  if (!limit.allowed) return NextResponse.json({ success: false, message: "Too many submissions. Please try again in a few minutes." }, { status: 429 });
  return null;
}

export async function GET(request: NextRequest) {
  if (!verifySiteSession(request.cookies.get(SITE_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: "Website authentication required." }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "The memories database is not configured." },
      { status: 503 },
    );
  }

  try {
    const memories = await withDbTimeout(
      prisma.memory.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          caption: true,
          imageUrl: true,
          createdAt: true,
        },
      }),
      8000,
    );

    return NextResponse.json({ success: true, memories });
  } catch (error) {
    console.error("Failed to read memories:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Unable to load memories. Check the database connection and apply the Prisma schema.",
      },
      { status: 503 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!verifySiteSession(request.cookies.get(SITE_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: "Website authentication required." }, { status: 401 });
  }
  const blocked = checkPublicSubmission(request);
  if (blocked) return blocked;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "DATABASE_URL is not configured on the server." },
      { status: 503 },
    );
  }

  const storageConfig = getMemoryStorageConfig();
  const storage = createMemoryStorageClient();
  if (!storageConfig || !storage) {
    return NextResponse.json(
      {
        success: false,
        message: "Supabase server configuration is missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      },
      { status: 503 },
    );
  }

  let body: { title?: unknown; caption?: unknown; storagePath?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const caption = typeof body.caption === "string" ? body.caption.trim() : "";
  const storagePath = typeof body.storagePath === "string" ? body.storagePath : "";

  if (!title || title.length > 120) {
    return NextResponse.json(
      { success: false, message: "A title of 1–120 characters is required." },
      { status: 400 },
    );
  }
  if (caption.length > 500) {
    return NextResponse.json(
      { success: false, message: "The caption must be 500 characters or fewer." },
      { status: 400 },
    );
  }

  const pathMatch = storagePath.match(
    /^memories\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|webp|gif)$/i,
  );
  if (!pathMatch) {
    return NextResponse.json(
      { success: false, message: "Invalid upload reference. Please upload the image again." },
      { status: 400 },
    );
  }

  const fileName = storagePath.slice("memories/".length);
  const { data: uploadedObjects, error: listError } = await storage.storage
    .from(storageConfig.bucket)
    .list("memories", { search: fileName, limit: 5 });

  if (listError) {
    console.error("Unable to verify uploaded memory:", listError.message);
    return NextResponse.json(
      { success: false, message: "Unable to verify the uploaded image in Supabase Storage." },
      { status: 502 },
    );
  }

  const uploaded = uploadedObjects?.find((object) => object.name === fileName);
  if (!uploaded) {
    return NextResponse.json(
      { success: false, message: "The uploaded image was not found in Supabase Storage. Please try again." },
      { status: 400 },
    );
  }

  const metadata = uploaded.metadata;
  const size = Number(metadata?.size);
  const contentType = typeof metadata?.mimetype === "string" ? metadata.mimetype : "";
  if (!Number.isInteger(size) || size <= 0 || size > MAX_MEMORY_IMAGE_BYTES ||
      !Object.hasOwn(MEMORY_IMAGE_TYPES, contentType) ||
      MEMORY_IMAGE_TYPES[contentType] !== pathMatch[2].toLowerCase()) {
    return NextResponse.json({ success: false, message: "Invalid uploaded image size or format." }, { status: 400 });
  }
  const imageUrl = storage.storage.from(storageConfig.bucket).getPublicUrl(storagePath).data.publicUrl;

  try {
    const memory = await withDbTimeout(
      prisma.memory.upsert({
        where: { storagePath },
        create: { title, caption, imageUrl, storagePath },
        update: {},
        select: {
          id: true,
          title: true,
          caption: true,
          imageUrl: true,
          createdAt: true,
        },
      }),
      8000,
    );

    return NextResponse.json({ success: true, memory }, { status: 201 });
  } catch (error) {
    console.error("Failed to save memory metadata:", error);

    // Keep the object for a retry: a timed-out or duplicate database write may have succeeded.

    return NextResponse.json(
      {
        success: false,
        message: "The photo could not be saved. Check that the Memory table exists by running npx prisma db push.",
      },
      { status: 503 },
    );
  }
}
