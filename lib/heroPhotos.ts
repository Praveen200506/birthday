import "server-only";

import { open, readdir } from "node:fs/promises";
import path from "node:path";
import { heroImages, type LocalPhotoMeta } from "@/data/heroImages";

const imageExtension = /\.(avif|gif|jpe?g|png|webp)$/i;
const metaByPath = new Map<string, LocalPhotoMeta>(heroImages.map((item) => [item.path, item]));

export type AlbumPhoto = {
  id: string;
  src: string;
  width: number;
  height: number;
  collection: "highlights" | "memories";
  title: string;
  caption?: string;
  date?: string;
};

/**
 * Lightweight, Turbopack-safe fallback dimension reader for any newly dropped
 * PNG/JPEG/GIF/WebP file not yet listed in data/heroImages.ts.
 */
async function readFallbackDimensions(filePath: string, fallbackWidth = 960, fallbackHeight = 1280) {
  let handle;
  try {
    handle = await open(filePath, "r");
    const buffer = Buffer.alloc(65536);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    const buf = buffer.subarray(0, bytesRead);

    // PNG: 8-byte signature + IHDR chunk (width at 16, height at 20)
    if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    // GIF: GIF87a / GIF89a (width at 6 LE, height at 8 LE)
    if (buf.length >= 10 && buf.toString("ascii", 0, 3) === "GIF") {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    // JPEG: scan SOF0..SOF3 markers (0xFFC0..0xFFC3)
    if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) break;
        const marker = buf[offset + 1];
        if (marker >= 0xc0 && marker <= 0xc3) {
          return { width: buf.readUInt16BE(offset + 7), height: buf.readUInt16BE(offset + 5) };
        }
        const segmentLength = buf.readUInt16BE(offset + 2);
        if (segmentLength < 2) break;
        offset += 2 + segmentLength;
      }
    }
  } catch {
    // Fall back safely.
  } finally {
    await handle?.close().catch(() => {});
  }
  return { width: fallbackWidth, height: fallbackHeight };
}

async function scanPhotoFolder(
  folder: "heroPagePhotos" | "photos",
  collection: "highlights" | "memories",
): Promise<AlbumPhoto[]> {
  const dir = path.join(process.cwd(), "public", folder);
  let files;
  try {
    files = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return heroImages
        .filter((item) => item.collection === collection)
        .map((item, idx) => ({
          id: `local-${collection}-${idx}`,
          src: `/${item.path.split("/").map(encodeURIComponent).join("/")}`,
          width: item.width,
          height: item.height,
          collection,
          title: item.title || `Keepsake frame ${idx + 1}`,
          caption: item.caption,
          date: item.date,
        }));
    }
    throw error;
  }

  const names = files
    .filter((entry) => entry.isFile() && imageExtension.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  return Promise.all(
    names.map(async (filename, idx) => {
      const relativePath = `${folder}/${filename}`;
      const manifest = metaByPath.get(relativePath);
      const dimensions = manifest
        ? { width: manifest.width, height: manifest.height }
        : await readFallbackDimensions(path.join(dir, filename));

      return {
        id: `local-${folder}-${filename}`,
        src: `/${folder}/${encodeURIComponent(filename)}`,
        width: dimensions.width,
        height: dimensions.height,
        collection,
        title: manifest?.title || `Moment ${idx + 1}`,
        caption: manifest?.caption,
        date: manifest?.date,
      };
    }),
  );
}

/** Return every photograph across heroPagePhotos and photos so zero photos are left out. */
export async function getAllAlbumPhotos(): Promise<AlbumPhoto[]> {
  const [highlights, memories] = await Promise.all([
    scanPhotoFolder("heroPagePhotos", "highlights"),
    scanPhotoFolder("photos", "memories"),
  ]);
  return [...highlights, ...memories];
}

/** Return the curated keepsake memories from public/photos for the Memory Room. */
export async function getCuratedMemoryPhotos(): Promise<AlbumPhoto[]> {
  return scanPhotoFolder("photos", "memories");
}
