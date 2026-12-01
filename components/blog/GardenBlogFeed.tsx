"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import type { BlogPostItem } from "./BlogCard";

const categories = ["All", "Memories", "Stories", "Thoughts", "Wishes", "Adventures"];

function StoryCard({ post, featured = false }: { post: BlogPostItem; featured?: boolean }) {
  const date = new Date(post.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  return (
    <article className={"journal-card" + (featured ? " journal-card--featured" : "")}>
      <Link href={"/blog/" + post.slug} className="journal-card__visual" aria-label={"Read " + post.title}>
        {post.coverImage ? <Image src={post.coverImage} alt="" fill sizes={featured ? "(max-width: 800px) 90vw, 55vw" : "(max-width: 800px) 90vw, 30vw"} /> : <span aria-hidden="true">{post.title.charAt(0)}</span>}
      </Link>
      <div className="journal-card__body">
        <p className="journal-card__meta">{post.category} <span aria-hidden="true">/</span> {date}</p>
        <h2><Link href={"/blog/" + post.slug}>{post.title}</Link></h2>
        <p className="journal-card__excerpt">{post.excerpt}</p>
        <div className="journal-card__foot">
          <span>By {post.authorName} · {post.readingTime}</span>
          <Link href={"/blog/" + post.slug} aria-label={"Read " + post.title}><ArrowUpRight size={20} /></Link>
        </div>
      </div>
    </article>
  );
}

export default function GardenBlogFeed() {
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/blog/posts")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || "Unable to open the journal.");
        if (active) { setPosts(data.posts || []); setDbConfigured(data.dbConfigured !== false); }
      })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to open the journal."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = posts.filter((post) => {
    const query = search.trim().toLowerCase();
    return (category === "All" || post.category.toLowerCase() === category.toLowerCase())
      && (!query || post.title.toLowerCase().includes(query) || post.excerpt.toLowerCase().includes(query));
  });
  const featured = category === "All" && !search.trim() ? filtered[0] : undefined;
  const others = featured ? filtered.slice(1) : filtered;

  return (
    <section className="journal-experience" aria-labelledby="journal-title">
      <header className="journal-experience__hero">
        <div>
          <p className="garden-kicker">Stories worth keeping</p>
          <h1 id="journal-title">The journal.</h1>
          <p>Thoughts, memories, and little notes from this birthday world.</p>
        </div>
      </header>
      <div className="journal-experience__main">
        <div className="journal-experience__tools">
          <div className="journal-experience__filters" aria-label="Filter stories by category">
            {categories.map((item) => <button type="button" key={item} onClick={() => setCategory(item)} aria-pressed={item === category}>{item}</button>)}
          </div>
          <div className="journal-experience__search">
            <Search size={17} aria-hidden="true" />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search stories" aria-label="Search stories" />
          </div>
        </div>
        {loading ? <p className="journal-experience__empty" role="status">Opening the journal…</p>
          : error ? <p className="journal-experience__empty" role="alert">{error}</p>
          : filtered.length === 0 ? (
            <div className="journal-experience__empty">
              <span aria-hidden="true">✳</span>
              <h2>{search || category !== "All" ? "No stories match that search." : "The first page is still waiting."}</h2>
              <p>{!dbConfigured ? "The journal database needs to be connected before stories can be saved." : search || category !== "All" ? "Try a different word or category." : "When a story is published, it will appear here."}</p>
              {(search || category !== "All") && <button type="button" onClick={() => { setSearch(""); setCategory("All"); }}>Clear filters</button>}
            </div>
          ) : (
            <div className="journal-experience__stories">
              {featured && <StoryCard post={featured} featured />}
              {others.length > 0 && <div className="journal-experience__grid">{others.map((post) => <StoryCard key={post.id} post={post} />)}</div>}
            </div>
          )}
        <div className="journal-experience__footer"><span>{posts.length} published {posts.length === 1 ? "story" : "stories"}</span><Link href="/blog/write">Go to the writing desk <ArrowUpRight size={17} /></Link></div>
      </div>
    </section>
  );
}
