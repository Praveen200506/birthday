import "server-only";

import { readdir } from "node:fs/promises";
import path from "node:path";
import { heroImages } from "@/data/heroImages";

const photoDirectory = path.join(process.cwd(), "public", "heroPagePhotos");
const imageExtension = /\.(avif|gif|jpe?g|png|webp)$/i;

export async function getHeroPhotos(): Promise<string[]> {
  let files;
  try {
    files = await readdir(photoDirectory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return heroImages.map((image) => `/${image}`);
    }
    throw error;
  }

  return files
    .filter((file) => file.isFile() && imageExtension.test(file.name))
    .map((file) => file.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((filename) => `/heroPagePhotos/${encodeURIComponent(filename)}`);
}
