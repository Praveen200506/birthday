import BirthdayHome from "@/components/BirthdayHome";
import { getHeroPhotos } from "@/lib/heroPhotos";

export const dynamic = "force-dynamic";

export default async function Home() {
  const heroPhotos = await getHeroPhotos();

  return (
    <main className="min-h-screen bg-transparent">
      <BirthdayHome photos={heroPhotos} />
    </main>
  );
}
