import BirthdayHome from "@/components/BirthdayHome";
import { getAllAlbumPhotos } from "@/lib/heroPhotos";

export const dynamic = "force-dynamic";

export default async function Home() {
  const albumPhotos = await getAllAlbumPhotos();

  return (
    <main className="min-h-screen bg-transparent">
      <BirthdayHome photos={albumPhotos} />
    </main>
  );
}
