import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BLOG_SESSION_COOKIE, BLOG_ADMIN_SESSION_COOKIE, verifyBlogReaderSession, verifyBlogAdminSession } from "@/lib/blogAuth";
import { SITE_SESSION_COOKIE, verifySiteSession } from "@/lib/siteAuth";
import type { BlogPost } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { prisma, isDatabaseConfigured, withDbTimeout } from "@/lib/db";
import { needsUnoptimizedImage } from "@/lib/galleryImage";
import MarkdownRenderer from "@/components/blog/MarkdownRenderer";

type Props = { params: Promise<{ slug: string }> };

type PostResult =
  | { status: "ok"; post: BlogPost }
  | { status: "not_found" }
  | { status: "unconfigured" }
  | { status: "error" };

async function findPost(slug: string): Promise<PostResult> {
  if (!isDatabaseConfigured()) return { status: "unconfigured" };
  try {
    const post = await withDbTimeout(prisma.blogPost.findUnique({ where: { slug } }), 6000);
    return post ? { status: "ok", post } : { status: "not_found" };
  } catch (error) {
    console.error("Unable to read journal story:", error);
    return { status: "error" };
  }
}

export const metadata: Metadata = { title: "Story | Sharmila's day", robots: { index: false, follow: false } };

export default async function BlogPostPage({ params }: Props) {
  const jar = await cookies();
  if (!verifySiteSession(jar.get(SITE_SESSION_COOKIE)?.value)) redirect("/unlock");
  if (!verifyBlogReaderSession(jar.get(BLOG_SESSION_COOKIE)?.value) && !verifyBlogAdminSession(jar.get(BLOG_ADMIN_SESSION_COOKIE)?.value)) redirect("/blog");
  const { slug } = await params;
  const result = await findPost(slug);
  if (result.status === "unconfigured" || result.status === "error") {
    return (
      <main className="journal-article journal-article--missing">

          <div className="journal-article__missing">
            <h1>The journal is temporarily unavailable.</h1>
            <p>
              {result.status === "unconfigured"
                ? "The journal database needs to be connected before stories can be read."
                : "Please try again in a moment."}
            </p>
            <Link href="/blog">Back to the journal <ArrowUpRight size={17} /></Link>
          </div>

      </main>
    );
  }
  if (result.status === "not_found" || !result.post.published) {
    return (
      <main className="journal-article journal-article--missing">

          <div className="journal-article__missing">
            <h1>This story is not here yet.</h1>
            <p>It may still be a draft, or it may have moved.</p>
            <Link href="/blog">Back to the journal <ArrowUpRight size={17} /></Link>
          </div>

      </main>
    );
  }
  const post = result.post;

  const date = new Date(post.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <main className="journal-article">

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
            {post.coverImage && <div className="journal-article__cover"><Image src={post.coverImage} alt={post.title} fill sizes="(max-width: 900px) 90vw, 800px" unoptimized={needsUnoptimizedImage(post.coverImage)} /></div>}
            {post.excerpt && <p className="journal-article__lead">{post.excerpt}</p>}
            <div className="journal-article__prose"><MarkdownRenderer content={post.content} /></div>
            <nav className="article-next" aria-label="Continue exploring"><Link href="/memories">Explore the memory room <ArrowUpRight size={17} /></Link><Link href="/letter">Read your letter <ArrowUpRight size={17} /></Link></nav>
            <footer className="journal-article__footer"><span>Made with care, for Sharmila.</span><Link href="/blog">More stories <ArrowUpRight size={17} /></Link></footer>
          </div>
        </article>

    </main>
  );
}
