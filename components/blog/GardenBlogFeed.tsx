"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Search, Sparkles } from "lucide-react";
import type { BlogPostItem } from "@/lib/blogTypes";
import { needsUnoptimizedImage } from "@/lib/galleryImage";

const categories = ["All", "Memories", "Stories", "Thoughts", "Wishes", "Adventures"];

function StoryCard({ post, featured = false }: { post: BlogPostItem; featured?: boolean }) {
  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return (
    <article className={"journal-card" + (featured ? " journal-card--featured" : "")}>
      <Link href={"/blog/" + post.slug} className="journal-card__visual" aria-label={"Read " + post.title}>
        {post.coverImage ? (
          <Image
            src={post.coverImage}
            alt=""
            fill
            sizes={featured ? "(max-width: 800px) 90vw, 55vw" : "(max-width: 800px) 90vw, 30vw"}
            unoptimized={needsUnoptimizedImage(post.coverImage)}
          />
        ) : (
          <span aria-hidden="true">{post.title.charAt(0)}</span>
        )}
      </Link>
      <div className="journal-card__body">
        <p className="journal-card__meta">
          {post.category} / {date}
        </p>
        <h2>
          <Link href={"/blog/" + post.slug}>{post.title}</Link>
        </h2>
        <p className="journal-card__excerpt">{post.excerpt}</p>
        <div className="journal-card__foot">
          <span>
            By {post.authorName} · {post.readingTime}
          </span>
          <Link href={"/blog/" + post.slug} aria-label={"Read " + post.title}>
            <ArrowUpRight size={19} />
          </Link>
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
  const [reload, setReload] = useState(0);
  const [sort, setSort] = useState("newest");
  const [dbConfigured, setDbConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/blog/posts")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || "Unable to open the journal.");
        if (active) {
          setPosts(data.posts || []);
          setDbConfigured(data.dbConfigured !== false);
        }
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to open the journal.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reload]);

  const filtered = posts
    .filter((post) => {
      const query = search.trim().toLowerCase();
      return (
        (category === "All" || post.category.toLowerCase() === category.toLowerCase()) &&
        (!query || post.title.toLowerCase().includes(query) || post.excerpt.toLowerCase().includes(query))
      );
    })
    .sort((a, b) => (sort === "newest" ? -1 : 1) * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));

  const featured = category === "All" && !search.trim() && sort === "newest" ? filtered[0] : undefined;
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
            {categories.map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => setCategory(item)}
                aria-pressed={item === category}
              >
                {item}
              </button>
            ))}
          </div>
          <label className="keepsake-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search stories…"
              aria-label="Search stories"
            />
          </label>
        </div>

        <div className="journal-results">
          <span role="status">
            {loading ? "Loading stories…" : `${filtered.length} of ${posts.length} stories`}
          </span>
          <label className="keepsake-sort">
            Sort by{" "}
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>

        {loading ? (
          <p className="journal-experience__empty" role="status">
            Opening the journal…
          </p>
        ) : error ? (
          <div className="journal-experience__empty">
            <h2>Could not open the journal.</h2>
            <p role="alert">{error}</p>
            <button
              type="button"
              className="garden-button"
              onClick={() => {
                setError(null);
                setLoading(true);
                setReload((value) => value + 1);
              }}
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="journal-experience__empty">
            <Sparkles size={28} aria-hidden="true" />
            <h2>
              {search || category !== "All" ? "No stories match that search." : "The first page is still waiting."}
            </h2>
            <p>
              {!dbConfigured
                ? "The journal database needs to be connected before stories can be saved."
                : search || category !== "All"
                  ? "Try a different word or category."
                  : "When a story is published, it will appear here."}
            </p>
            {(search || category !== "All") && (
              <button
                type="button"
                className="quiet-action"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                  setSort("newest");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="journal-experience__stories">
            {featured && <StoryCard post={featured} featured />}
            {others.length > 0 && (
              <div className="journal-experience__grid">
                {others.map((post) => (
                  <StoryCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="journal-experience__footer">
          <span>
            {posts.length} published {posts.length === 1 ? "story" : "stories"}
          </span>
          <Link href="/blog/write">
            Go to the writing desk <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}
