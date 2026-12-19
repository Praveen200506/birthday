import "server-only";

import { open, readdir } from "node:fs/promises";
import path from "node:path";
import { heroImages, type LocalPhotoMeta } from "@/data/heroImages";

const photoDirectory = path.join(process.cwd(), "public", "heroPagePhotos");
const imageExtension = /\.(avif|gif|jpe?g|png|webp)$/i;
const metaByPath = new Map<string, LocalPhotoMeta>(heroImages.map((item) => [item.path, item]));

export type AlbumPhoto = {
  id: string;
  src: string;
  width: number;
  height: number;
  title: string;
};

async function readFallbackDimensions(filePath: string, fallbackWidth = 960, fallbackHeight = 1280) {
  let handle;
  try {
    handle = await open(filePath, "r");
    const buffer = Buffer.alloc(65536);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    const buf = buffer.subarray(0, bytesRead);

    if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    if (buf.length >= 10 && buf.toString("ascii", 0, 3) === "GIF") {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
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

let cachedHeroPhotos: AlbumPhoto[] | null = null;

/** Return every photograph in public/heroPagePhotos for the homepage gallery (no limit/truncation). */
export async function getHeroPhotos(): Promise<AlbumPhoto[]> {
  if (process.env.NODE_ENV === "production" && cachedHeroPhotos) {
    return cachedHeroPhotos;
  }

  let files;
  try {
    files = await readdir(photoDirectory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      const fallback = heroImages.map((item, idx) => ({
        id: `hero-${idx}`,
        src: `/${item.path.split("/").map(encodeURIComponent).join("/")}`,
        width: item.width,
        height: item.height,
        title: `Birthday photograph ${idx + 1}`,
      }));
      if (process.env.NODE_ENV === "production") cachedHeroPhotos = fallback;
      return fallback;
    }
    throw error;
  }

  const names = files
    .filter((entry) => entry.isFile() && imageExtension.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const result = await Promise.all(
    names.map(async (filename, idx) => {
      const relativePath = `heroPagePhotos/${filename}`;
      const manifest = metaByPath.get(relativePath);
      const dimensions = manifest
        ? { width: manifest.width, height: manifest.height }
        : await readFallbackDimensions(path.join(photoDirectory, filename));

      return {
        id: `hero-${filename}`,
        src: `/heroPagePhotos/${encodeURIComponent(filename)}`,
        width: dimensions.width,
        height: dimensions.height,
        title: `Birthday photograph ${idx + 1}`,
      };
    }),
  );
  if (process.env.NODE_ENV === "production") cachedHeroPhotos = result;
  return result;
}
