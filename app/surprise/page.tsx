import type { Metadata } from "next";
import GardenSurprise from "@/components/GardenSurprise";

export const metadata: Metadata = {
    title: "Surprise | Sharmila's day",
};

export default function SurprisePage() {
    return (
        <main className="min-h-screen w-full max-w-full overflow-x-hidden">
            <GardenSurprise />
        </main>
    );
}
