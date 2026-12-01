import { Metadata } from "next";
import BlogAuthWrapper from "@/components/blog/BlogAuthWrapper";
import GardenBlogFeed from "@/components/blog/GardenBlogFeed";

export const metadata: Metadata = {
  title: "Our Journal & Stories 📖 | Birthday Celebration",
  description: "A personal collection of thoughts, stories, and warm memories.",
};

export default function BlogPage() {
  return (
    <main className="min-h-screen">
      <BlogAuthWrapper>
        <GardenBlogFeed />
      </BlogAuthWrapper>
    </main>
  );
}
