import GardenMemoryGallery from "@/components/GardenMemoryGallery";
import { getCuratedMemoryPhotos } from "@/lib/heroPhotos";

export const dynamic = "force-dynamic";

export default async function MemoriesPage() {
  const curatedPhotos = await getCuratedMemoryPhotos();

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden">
      <GardenMemoryGallery initialCurated={curatedPhotos} />
    </main>
  );
}
