// Measure the generated artwork; this never rewrites the source images.
import { createRequire } from "node:module";
import { writeFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

const sources = {
  actions: { file: "public/pet/actions-v3.webp", cuts: [0, 230, 434, 627, 815, 1028, 1254], referenceHeight: 155 },
  locomotion: { file: "public/pet/locomotion-v2.webp", cuts: [0, 181, 362], referenceHeight: 167.5 },
};

async function measure() {
  const metadata = {};
  for (const [name, source] of Object.entries(sources)) {
    const { data, info } = await sharp(source.file).raw().toBuffer({ resolveWithObject: true });
    const rows = [];
    for (let row = 0; row < source.cuts.length - 1; row++) {
      const frames = [];
      for (let column = 0; column < 6; column++) {
        const cellLeft = column * info.width / 6;
        const cellRight = (column + 1) * info.width / 6;
        let left = cellRight, top = source.cuts[row + 1], right = cellLeft, bottom = source.cuts[row];
        for (let y = source.cuts[row]; y < source.cuts[row + 1]; y++) {
          for (let x = cellLeft; x < cellRight; x++) {
            if (data[(y * info.width + x) * info.channels + 3] > 12) {
              left = Math.min(left, x); right = Math.max(right, x);
              top = Math.min(top, y); bottom = Math.max(bottom, y);
            }
          }
        }
        left = Math.max(cellLeft, left - 3); right = Math.min(cellRight - 1, right + 3);
        top = Math.max(source.cuts[row], top - 3); bottom = Math.min(source.cuts[row + 1] - 1, bottom + 3);
        frames.push({ x: left, y: top, width: right - left + 1, height: bottom - top + 1 });
      }
      rows.push({ baseline: Math.max(...frames.map((frame) => frame.y + frame.height)), frames });
    }
    metadata[name] = { src: source.file.replace("public", ""), referenceHeight: source.referenceHeight, rows };
  }
  await writeFile("data/mascotFrames.json", JSON.stringify(metadata, null, 2) + "\n");
}

measure().catch((error) => { console.error(error); process.exitCode = 1; });
