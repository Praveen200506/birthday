import type { Metadata } from "next";
import GardenLetter from "@/components/GardenLetter";

export const metadata: Metadata = {
    title: "Letter | Sharmila's day",
};

export default function LetterPage() {
    return (
        <main className="min-h-screen w-full max-w-full overflow-x-hidden">
            <GardenLetter />
        </main>
    );
}
