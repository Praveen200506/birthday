"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Feather,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  LogOut,
  CheckCircle,
  AlertCircle,
  FileText,
  Send,
  BookOpen,
  X,
} from "lucide-react";
import Link from "next/link";
import MarkdownRenderer from "@/components/blog/MarkdownRenderer";
import { BlogPostItem } from "@/lib/blogTypes";

type AuthState = "checking" | "admin" | "unauthenticated";

export default function AuthorDashboardPage() {
  const router = useRouter();
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingPublished, setEditingPublished] = useState<boolean | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Wishes");
  const [authorName, setAuthorName] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [previewMode, setPreviewMode] = useState(false);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    setPostsError(null);
    try {
      const res = await fetch("/api/blog/posts?all=true");
      const data = await res.json();
      if (res.ok && data.success) {
        setPosts(data.posts || []);
      } else {
        setPostsError(data.message || "Unable to load stories.");
      }
    } catch {
      setPostsError("Unable to load stories right now.");
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const checkAdmin = async () => {
      try {
        const res = await fetch("/api/blog/auth/admin");
        const data = await res.json();
        if (!active) return;
        if (res.ok && data.authenticated) {
          setAuthState("admin");
          loadPosts();
        } else {
          setAuthState("unauthenticated");
          router.replace("/blog/write/login");
        }
      } catch {
        if (!active) return;
        setAuthState("unauthenticated");
        router.replace("/blog/write/login");
      }
    };
    checkAdmin();
    return () => {
      active = false;
    };
  }, [loadPosts, router]);

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/blog/auth/admin", { method: "DELETE" });
      if (!res.ok) {
        setMessage({ text: "Could not sign out right now. Please try again.", type: "error" });
        return;
      }
      setAuthState("unauthenticated");
      router.replace("/blog/write/login");
    } catch {
      setMessage({ text: "Could not sign out right now. Please try again.", type: "error" });
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setEditingPublished(null);
    setTitle("");
    setSlug("");
    setCategory("Wishes");
    setAuthorName("");
    setCoverImage("");
    setExcerpt("");
    setContent("");
    setPreviewMode(false);
  };

  const handleEdit = (post: BlogPostItem) => {
    setEditingId(post.id);
    setEditingPublished(post.published);
    setTitle(post.title);
    setSlug(post.slug);
    setCategory(post.category);
    setAuthorName(post.authorName);
    setCoverImage(post.coverImage || "");
    setExcerpt(post.excerpt);
    setContent(post.content);
    setPreviewMode(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (publishStatus = true) => {
    if (!title.trim() || !content.trim()) {
      setMessage({ text: "Please provide a title and your message/story.", type: "error" });
      return;
    }

    if (slug.trim() && !/[a-z0-9]/i.test(slug)) {
      setMessage({ text: "Custom slug must include letters or numbers.", type: "error" });
      return;
    }

    setSubmitting(true);
    setMessage(null);
    setPublishedSlug(null);

    const payload = {
      title,
      slug: slug.trim() || undefined,
      category,
      authorName: authorName.trim() || "A Friend",
      coverImage: coverImage.trim() || null,
      excerpt: excerpt.trim() || undefined,
      content,
      published: publishStatus,
    };

    try {
      const url = editingId ? `/api/blog/posts/${editingId}` : "/api/blog/posts";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        let statusText: string;
        if (!editingId) {
          statusText = publishStatus
            ? "Your story has been published to the journal."
            : "Draft saved to the journal.";
        } else if (editingPublished === false) {
          statusText = publishStatus
            ? "Your story has been published to the journal."
            : "Draft updated.";
        } else {
          statusText = publishStatus
            ? "Story updated successfully."
            : "Story moved to drafts.";
        }

        setMessage({
          text: statusText,
          type: "success",
        });
        if (publishStatus && data.post?.slug) {
          setPublishedSlug(data.post.slug);
        }
        resetForm();
        loadPosts();
      } else {
        setMessage({ text: data.message || "Failed to save story.", type: "error" });
      }
    } catch {
      setMessage({ text: "An error occurred while saving.", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublish = async (post: BlogPostItem) => {
    try {
      const res = await fetch(`/api/blog/posts/${post.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !post.published }),
      });
      if (res.ok) {
        if (editingId === post.id) {
          setEditingPublished(!post.published);
        }
        loadPosts();
      } else {
        setMessage({ text: "Could not update story visibility.", type: "error" });
      }
    } catch {
      setMessage({ text: "Could not update story visibility.", type: "error" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this story?")) return;

    try {
      const res = await fetch(`/api/blog/posts/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (editingId === id) resetForm();
        loadPosts();
      } else {
        setMessage({ text: "Could not delete this story.", type: "error" });
      }
    } catch {
      setMessage({ text: "Could not delete this story.", type: "error" });
    }
  };

  if (authState === "checking") {
    return (
      <main className="author-experience">
        <div className="author-desk__gate" role="status">
          <span className="author-desk__icon" aria-hidden="true">
            <Feather size={22} />
          </span>
          <p className="garden-kicker">For the author</p>
          <p>Checking author access…</p>
        </div>
      </main>
    );
  }

  if (authState === "unauthenticated") {
    return (
      <main className="author-experience">
        <div className="author-desk__gate">
          <span className="author-desk__icon" aria-hidden="true">
            <Feather size={22} />
          </span>
          <p className="garden-kicker">For the author</p>
          <h1>Author sign in required.</h1>
          <p>Redirecting you to the writing desk sign in page.</p>
          <Link href="/blog/write/login" className="garden-button">
            Go to author sign in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="author-experience">
      <div className="author-desk">
        <header className="author-desk__header">
          <div className="author-desk__brand">
            <span className="author-desk__icon" aria-hidden="true">
              <Feather size={22} />
            </span>
            <div>
              <p className="garden-kicker">Author mode</p>
              <h1 className="author-desk__title font-display">The writing desk</h1>
              <p className="author-desk__subtitle">
                Write, edit, and publish a memory or wish for Sharmila.
              </p>
            </div>
          </div>

          <div className="author-desk__header-actions">
            <Link href="/blog" className="garden-button garden-button--soft">
              <BookOpen size={15} aria-hidden="true" />
              <span>Back to journal</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="garden-button garden-button--soft"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {message && (
          <div
            role={message.type === "error" ? "alert" : "status"}
            className={`author-desk__status author-desk__status--${message.type}`}
          >
            <div className="author-desk__status-text">
              {message.type === "success" ? (
                <CheckCircle size={18} aria-hidden="true" />
              ) : (
                <AlertCircle size={18} aria-hidden="true" />
              )}
              <span>{message.text}</span>
            </div>

            <div className="author-desk__status-actions">
              {publishedSlug && (
                <Link href={`/blog/${publishedSlug}`} className="garden-button">
                  View story
                </Link>
              )}
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => {
                  setMessage(null);
                  setPublishedSlug(null);
                }}
                className="author-desk__dismiss"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <nav className="editor-jump" aria-label="Writing desk sections">
          <a href="#story-editor">Compose a story</a>
          <a href="#story-library">Manage stories</a>
        </nav>

        <section id="story-editor" className="author-desk__card">
          <div className="author-desk__card-head">
            <h2 className="author-desk__card-title font-display">
              <FileText size={19} aria-hidden="true" />
              <span>{editingId ? "Edit story" : "Compose your story or wish"}</span>
            </h2>

            {editingId && (
              <button type="button" onClick={resetForm} className="quiet-action">
                Cancel edit
              </button>
            )}
          </div>

          <div className="author-desk__fields">
            <div className="author-desk__row">
              <div>
                <label htmlFor="story-author" className="author-desk__label">
                  Your name (Author) *
                </label>
                <input
                  id="story-author"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g., Praveen, Sharmila, A Bestie..."
                  className="author-desk__input"
                />
              </div>

              <div>
                <label htmlFor="story-category" className="author-desk__label">
                  Category
                </label>
                <select
                  id="story-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="author-desk__select"
                >
                  <option value="Wishes">Wishes</option>
                  <option value="Memories">Memories</option>
                  <option value="Stories">Stories</option>
                  <option value="Thoughts">Thoughts</option>
                  <option value="Adventures">Adventures</option>
                </select>
              </div>
            </div>

            <div className="author-desk__row">
              <div>
                <label htmlFor="story-title" className="author-desk__label">
                  Story / wish title *
                </label>
                <input
                  id="story-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Happy Birthday to my favorite person"
                  className="author-desk__input"
                />
              </div>

              <div>
                <label htmlFor="story-slug" className="author-desk__label">
                  Custom slug (optional)
                </label>
                <input
                  id="story-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-generated-from-title"
                  className="author-desk__input"
                />
              </div>
            </div>

            <div className="author-desk__row">
              <div>
                <label htmlFor="story-cover" className="author-desk__label">
                  Cover image URL (optional)
                </label>
                <input
                  id="story-cover"
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="/heroPagePhotos/IMG-20260128-WA0001.jpg or https://..."
                  className="author-desk__input"
                />
              </div>

              <div>
                <label htmlFor="story-excerpt" className="author-desk__label">
                  Short subtitle / teaser (optional)
                </label>
                <input
                  id="story-excerpt"
                  type="text"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="A short one-line summary or sweet note..."
                  className="author-desk__input"
                />
              </div>
            </div>

            <div>
              <div className="author-desk__content-head">
                <label htmlFor="story-content" className="author-desk__label">
                  Your story / message (Markdown supported) *
                </label>
                <div className="author-desk__tabs" role="group" aria-label="Editor view">
                  <button
                    type="button"
                    aria-pressed={!previewMode}
                    onClick={() => setPreviewMode(false)}
                    className="author-desk__tab"
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewMode}
                    onClick={() => setPreviewMode(true)}
                    className="author-desk__tab"
                  >
                    Preview
                  </button>
                </div>
              </div>

              {!previewMode ? (
                <textarea
                  id="story-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={8}
                  placeholder="Write your heartfelt message here. You can use paragraphs, **bold**, *italic*, > quotes, and [links](url)."
                  className="author-desk__textarea"
                />
              ) : (
                <div className="author-desk__preview">
                  {content ? (
                    <MarkdownRenderer content={content} />
                  ) : (
                    <p className="author-desk__preview-empty">
                      Write something to see a live preview here.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="author-desk__actions">
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                disabled={submitting}
                className="garden-button garden-button--soft"
              >
                <span>
                  {editingId && editingPublished === false ? "Update draft" : "Save as draft"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                disabled={submitting}
                className="garden-button"
              >
                <Send size={15} aria-hidden="true" />
                <span>
                  {editingId && editingPublished === true ? "Update story" : "Publish story"}
                </span>
              </button>
            </div>
          </div>
        </section>

        <section id="story-library" className="author-desk__card">
          <div className="author-desk__card-head">
            <h2 className="author-desk__card-title font-display">
              <span>Story management ({posts.length})</span>
            </h2>
          </div>

          {loadingPosts ? (
            <p className="author-desk__empty" role="status">
              Loading stories…
            </p>
          ) : postsError ? (
            <p className="author-desk__empty" role="alert">
              {postsError}
            </p>
          ) : posts.length === 0 ? (
            <p className="author-desk__empty">No stories found.</p>
          ) : (
            <div className="author-desk__table-wrap">
              <table className="author-desk__table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link
                          href={`/blog/${p.slug}`}
                          target="_blank"
                          className="author-desk__post-link"
                        >
                          {p.title}
                        </Link>
                      </td>
                      <td className="author-desk__author-cell">{p.authorName}</td>
                      <td>
                        <span className="author-desk__chip">{p.category}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(p)}
                          className={`author-desk__status-btn ${
                            p.published
                              ? "author-desk__status-btn--published"
                              : "author-desk__status-btn--draft"
                          }`}
                        >
                          {p.published ? (
                            <Eye size={13} aria-hidden="true" />
                          ) : (
                            <EyeOff size={13} aria-hidden="true" />
                          )}
                          <span>{p.published ? "Published" : "Draft"}</span>
                        </button>
                      </td>
                      <td>
                        <div className="author-desk__row-actions">
                          <button
                            type="button"
                            onClick={() => handleEdit(p)}
                            className="author-desk__icon-btn"
                            aria-label={`Edit ${p.title}`}
                            title="Edit"
                          >
                            <Edit2 size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            className="author-desk__icon-btn author-desk__icon-btn--danger"
                            aria-label={`Delete ${p.title}`}
                            title="Delete"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
