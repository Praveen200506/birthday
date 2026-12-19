import type { Metadata } from "next";
import GardenMemoryGallery from "@/components/GardenMemoryGallery";

export const metadata: Metadata = {
  title: "Memories | Sharmila's day",
};

export default function MemoriesPage() {
  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden">
      <GardenMemoryGallery />
    </main>
  );
}
