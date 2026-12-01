import type { Metadata } from "next";
import type { BlogPost } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { prisma, isDatabaseConfigured, withDbTimeout } from "@/lib/db";
import BlogAuthWrapper from "@/components/blog/BlogAuthWrapper";
import MarkdownRenderer from "@/components/blog/MarkdownRenderer";

type Props = { params: Promise<{ slug: string }> };

async function findPost(slug: string): Promise<BlogPost | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    return await withDbTimeout(prisma.blogPost.findUnique({ where: { slug } }), 6000);
  } catch (error) {
    console.error("Unable to read journal story:", error);
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await findPost(slug);
  if (!post || !post.published) return { title: "Story | Journal" };
  return {
    title: post.title + " | Journal",
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images: post.coverImage ? [{ url: post.coverImage }] : [],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await findPost(slug);
  if (!post || !post.published) {
    return (
      <main className="journal-article journal-article--missing">
        <BlogAuthWrapper>
          <div className="journal-article__missing">
            <h1>This story is not here yet.</h1>
            <p>It may still be a draft, or it may have moved.</p>
            <Link href="/blog">Back to the journal <ArrowUpRight size={17} /></Link>
          </div>
        </BlogAuthWrapper>
      </main>
    );
  }

  const date = new Date(post.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <main className="journal-article">
      <BlogAuthWrapper>
        <article>
          <header className="journal-article__hero">
            <div>
              <Link href="/blog" className="journal-article__back"><ArrowLeft size={16} /> Back to the journal</Link>
              <p className="garden-kicker">{post.category} / {date}</p>
              <h1>{post.title}</h1>
              <p className="journal-article__byline">Written by {post.authorName} · {post.readingTime}</p>
            </div>
          </header>
          <div className="journal-article__body">
            {post.coverImage && <div className="journal-article__cover"><Image src={post.coverImage} alt={post.title} fill sizes="(max-width: 900px) 90vw, 800px" /></div>}
            {post.excerpt && <p className="journal-article__lead">{post.excerpt}</p>}
            <div className="journal-article__prose"><MarkdownRenderer content={post.content} /></div>
            <footer className="journal-article__footer"><span>Made with care, for Sharmila.</span><Link href="/blog">More stories <ArrowUpRight size={17} /></Link></footer>
          </div>
        </article>
      </BlogAuthWrapper>
    </main>
  );
}
