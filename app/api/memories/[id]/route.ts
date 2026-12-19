import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { sameOrigin } from "@/lib/requestSecurity";
import { SITE_SESSION_COOKIE, verifySiteSession } from "@/lib/siteAuth";
import { BLOG_ADMIN_SESSION_COOKIE, verifyBlogAdminSession } from "@/lib/blogAuth";
import { prisma, isDatabaseConfigured, withDbTimeout } from "@/lib/db";
import { createMemoryStorageClient, getMemoryStorageConfig } from "@/lib/memoryStorage";

export const runtime = "nodejs";

function authorizeMemoryAdmin(request: NextRequest): NextResponse | null {
  if (!verifySiteSession(request.cookies.get(SITE_SESSION_COOKIE)?.value)) {
    return NextResponse.json(
      { success: false, message: "Website authentication required." },
      { status: 401 },
    );
  }
  if (!sameOrigin(request.headers)) {
    return NextResponse.json(
      { success: false, message: "Manage memories from this website only." },
      { status: 403 },
    );
  }
  if (!verifyBlogAdminSession(request.cookies.get(BLOG_ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json(
      { success: false, message: "Author privileges are required to edit or delete memories." },
      { status: 403 },
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "The memories database is not configured." },
      { status: 503 },
    );
  }
  return null;
}

function validateMemoryId(rawId: unknown): string | null {
  if (typeof rawId !== "string") return null;
  const trimmed = rawId.trim();
  if (!trimmed || trimmed.length > 100 || trimmed !== rawId) return null;
  return trimmed;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const denied = authorizeMemoryAdmin(request);
  if (denied) return denied;

  const { id: rawId } = await context.params;
  const id = validateMemoryId(rawId);
  if (!id) {
    return NextResponse.json(
      { success: false, message: "Invalid memory ID." },
      { status: 400 },
    );
  }

  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request body." },
      { status: 400 },
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return NextResponse.json(
      { success: false, message: "Invalid request body." },
      { status: 400 },
    );
  }

  const body = parsed as { title?: unknown; caption?: unknown };
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 120) {
    return NextResponse.json(
      { success: false, message: "A title of 1–120 characters is required." },
      { status: 400 },
    );
  }

  let caption: string | undefined;
  if (body.caption !== undefined) {
    if (typeof body.caption !== "string") {
      return NextResponse.json(
        { success: false, message: "The caption must be 500 characters or fewer." },
        { status: 400 },
      );
    }
    caption = body.caption.trim();
    if (caption.length > 500) {
      return NextResponse.json(
        { success: false, message: "The caption must be 500 characters or fewer." },
        { status: 400 },
      );
    }
  }

  try {
    const existing = await withDbTimeout(
      prisma.memory.findUnique({
        where: { id },
        select: { id: true },
      }),
      8000,
    );

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Memory not found." },
        { status: 404 },
      );
    }

    const memory = await withDbTimeout(
      prisma.memory.update({
        where: { id },
        data: caption === undefined ? { title } : { title, caption },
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

    return NextResponse.json({ success: true, memory });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json(
        { success: false, message: "Memory not found." },
        { status: 404 },
      );
    }
    console.error("Failed to update memory:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update memory. Please try again." },
      { status: 503 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const denied = authorizeMemoryAdmin(request);
  if (denied) return denied;

  const { id: rawId } = await context.params;
  const id = validateMemoryId(rawId);
  if (!id) {
    return NextResponse.json(
      { success: false, message: "Invalid memory ID." },
      { status: 400 },
    );
  }

  let storagePath: string;
  try {
    const existing = await withDbTimeout(
      prisma.memory.findUnique({
        where: { id },
        select: { id: true, storagePath: true },
      }),
      8000,
    );

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Memory not found." },
        { status: 404 },
      );
    }

    await withDbTimeout(
      prisma.memory.delete({
        where: { id },
      }),
      8000,
    );

    storagePath = existing.storagePath;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json(
        { success: false, message: "Memory not found." },
        { status: 404 },
      );
    }
    console.error("Failed to delete memory:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete memory. Please try again." },
      { status: 503 },
    );
  }

  const storageConfig = getMemoryStorageConfig();
  const storage = createMemoryStorageClient();
  if (storageConfig && storage && storagePath) {
    try {
      const { error: removeError } = await storage.storage
        .from(storageConfig.bucket)
        .remove([storagePath]);
      if (removeError) {
        console.error("Failed to delete memory object from storage:", removeError.message);
      }
    } catch (storageError) {
      console.error("Unexpected error deleting memory object from storage:", storageError);
    }
  }

  return NextResponse.json({ success: true, message: "Memory deleted." });
}
