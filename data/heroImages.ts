export type LocalPhotoMeta = {
  path: string;
  width: number;
  height: number;
};

/**
 * Fallback manifest of the 20 hero page photographs in public/heroPagePhotos.
 */
export const heroImages: readonly LocalPhotoMeta[] = [
  { path: "heroPagePhotos/IMG-20260128-WA0000.jpg", width: 780, height: 1040 },
  { path: "heroPagePhotos/IMG-20260128-WA0001.jpg", width: 853, height: 1280 },
  { path: "heroPagePhotos/IMG-20260128-WA0003.jpg", width: 960, height: 1280 },
  { path: "heroPagePhotos/IMG-20260128-WA0004.jpg", width: 900, height: 1600 },
  { path: "heroPagePhotos/IMG-20260128-WA0005.jpg", width: 960, height: 1280 },
  { path: "heroPagePhotos/IMG-20260128-WA0008.jpg", width: 1064, height: 1600 },
  { path: "heroPagePhotos/IMG-20260128-WA0009.jpg", width: 960, height: 1280 },
  { path: "heroPagePhotos/IMG-20260128-WA0010.jpg", width: 1060, height: 1188 },
  { path: "heroPagePhotos/IMG-20260128-WA0011.jpg", width: 720, height: 1280 },
  { path: "heroPagePhotos/IMG-20260128-WA0012.jpg", width: 960, height: 1280 },
  { path: "heroPagePhotos/IMG-20260128-WA0013.jpg", width: 960, height: 1280 },
  { path: "heroPagePhotos/IMG-20260128-WA0014.jpg", width: 960, height: 1280 },
  { path: "heroPagePhotos/IMG-20260128-WA0016.jpg", width: 1200, height: 1600 },
  { path: "heroPagePhotos/IMG-20260128-WA0018.jpg", width: 3072, height: 4096 },
  { path: "heroPagePhotos/IMG-20260128-WA0031.jpg", width: 2304, height: 4096 },
  { path: "heroPagePhotos/IMG-20260128-WA0035.jpg", width: 3024, height: 4032 },
  { path: "heroPagePhotos/IMG-20260128-WA0037.jpg", width: 3000, height: 4000 },
  { path: "heroPagePhotos/IMG-20260128-WA0038.jpg", width: 3024, height: 4032 },
  { path: "heroPagePhotos/IMG_20250901_225137.jpg", width: 2250, height: 4000 },
  { path: "heroPagePhotos/IMG_20260128_182739.jpg", width: 529, height: 836 },
] as const;
