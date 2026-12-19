"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Images,
  Pencil,
  Plus,
  Search,
  Shuffle,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { needsUnoptimizedImage } from "@/lib/galleryImage";
import KeepsakeDialog from "./KeepsakeDialog";

type Memory = {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  createdAt: string;
};

const MAX_IMAGE_SIZE = 15 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const DB_UNAVAILABLE_RE = /database|prisma|not configured/i;

function sortMemories(items: Memory[], sort: "newest" | "oldest"): Memory[] {
  return [...items].sort(
    (a, b) =>
      (sort === "newest" ? -1 : 1) *
      (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
  );
}

export default function GardenMemoryGallery() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dbUnavailable, setDbUnavailable] = useState(false);
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [isShuffled, setIsShuffled] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [uploadStage, setUploadStage] = useState("Preparing…");
  const [showUploader, setShowUploader] = useState(false);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/memories", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const message =
            typeof data?.message === "string" && data.message
              ? data.message
              : "Unable to load memories.";
          const unavailable = response.status === 503 || DB_UNAVAILABLE_RE.test(message);
          if (!cancelled) {
            if (unavailable) {
              setDbUnavailable(true);
              setShowUploader(false);
            }
            setLoadError(message);
          }
          return;
        }
        if (!cancelled) {
          setMemories(Array.isArray(data.memories) ? data.memories : []);
          setDbUnavailable(false);
          setLoadError(null);
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          const message = cause instanceof Error ? cause.message : "Unable to load memories.";
          if (DB_UNAVAILABLE_RE.test(message)) {
            setDbUnavailable(true);
            setShowUploader(false);
          }
          setLoadError(message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  useEffect(() => {
    if (!isShuffled) {
      setOrderedIds(sortMemories(memories, sort).map((memory) => memory.id));
    }
  }, [memories, isShuffled, sort]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const closeUploader = useCallback(() => {
    setShowUploader(false);
    setTitle("");
    setCaption("");
    setFile(null);
    setError(null);
  }, []);

  const openMemory = (memory: Memory) => {
    setSelectedMemory(memory);
    setIsEditing(false);
    setConfirmingDelete(false);
    setViewerError(null);
  };

  const openMemoryForEdit = (memory: Memory) => {
    setSelectedMemory(memory);
    setEditTitle(memory.title);
    setEditCaption(memory.caption);
    setConfirmingDelete(false);
    setViewerError(null);
    setIsEditing(true);
  };

  const openMemoryForDelete = (memory: Memory) => {
    setSelectedMemory(memory);
    setIsEditing(false);
    setViewerError(null);
    setConfirmingDelete(true);
  };

  const closeViewer = useCallback(() => {
    if (editSaving || deleting) return;
    setSelectedMemory(null);
    setIsEditing(false);
    setConfirmingDelete(false);
    setViewerError(null);
  }, [editSaving, deleting]);

  const startEdit = () => {
    if (!selectedMemory) return;
    setEditTitle(selectedMemory.title);
    setEditCaption(selectedMemory.caption);
    setConfirmingDelete(false);
    setViewerError(null);
    setIsEditing(true);
  };

  const saveEdit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedMemory || editSaving || deleting) return;

    const nextTitle = editTitle.trim();
    const nextCaption = editCaption.trim();
    if (!nextTitle || nextTitle.length > 120) {
      setViewerError("A title of 1–120 characters is required.");
      return;
    }
    if (nextCaption.length > 500) {
      setViewerError("The caption must be 500 characters or fewer.");
      return;
    }

    setEditSaving(true);
    setViewerError(null);
    setNotice(null);

    try {
      const response = await fetch(`/api/memories/${encodeURIComponent(selectedMemory.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: nextTitle, caption: nextCaption }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success || !data.memory) {
        throw new Error(data.message || "Could not update this memory.");
      }

      const updated = data.memory as Memory;
      setMemories((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setSelectedMemory(updated);
      setIsEditing(false);
      setNotice("Memory updated.");
    } catch (cause) {
      setViewerError(cause instanceof Error ? cause.message : "Could not update this memory.");
    } finally {
      setEditSaving(false);
    }
  };

  const deleteMemory = async () => {
    if (!selectedMemory || deleting || editSaving) return;

    const targetId = selectedMemory.id;
    setDeleting(true);
    setViewerError(null);
    setNotice(null);

    try {
      const response = await fetch(`/api/memories/${encodeURIComponent(targetId)}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not delete this memory.");
      }

      setMemories((current) => current.filter((item) => item.id !== targetId));
      setOrderedIds((current) => current.filter((id) => id !== targetId));
      setSelectedMemory(null);
      setIsEditing(false);
      setConfirmingDelete(false);
      setViewerError(null);
      setNotice("Memory deleted.");
    } catch (cause) {
      setViewerError(cause instanceof Error ? cause.message : "Could not delete this memory.");
    } finally {
      setDeleting(false);
    }
  };

  const uploadMemory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!title.trim()) {
      setError("Give this memory a title.");
      return;
    }
    if (!file) {
      setError("Choose a photograph.");
      return;
    }
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
      setError("Choose an image no larger than 15 MB.");
      return;
    }

    setSubmitting(true);
    setUploadStage("Preparing upload…");
    setError(null);
    setNotice(null);

    try {
      const prepared = await fetch("/api/memories/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, size: file.size }),
      });
      const upload = await prepared.json();
      if (!prepared.ok || !upload.success) throw new Error(upload.message || "Could not prepare upload.");

      const { createClient } = await import("@supabase/supabase-js");
      const supabase = createClient(upload.supabaseUrl, upload.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      setUploadStage("Uploading photograph…");
      const { error: uploadError } = await supabase.storage
        .from(upload.bucket)
        .uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (uploadError) throw new Error("Could not upload the photograph. Please try again.");

      setUploadStage("Saving memory…");
      const response = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), caption: caption.trim(), storagePath: upload.path }),
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.memory?.imageUrl) {
        throw new Error(data.message || "Could not save this memory.");
      }

      const saved = data.memory as Memory;
      setMemories((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
      setIsShuffled(false);
      setOrderedIds((current) => [saved.id, ...current.filter((id) => id !== saved.id)]);
      setSearch("");
      closeUploader();
      setNotice("Your new memory has been saved to the room.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this memory.");
    } finally {
      setSubmitting(false);
    }
  };

  const shuffle = () => {
    setIsShuffled(true);
    setOrderedIds(() => {
      const next = memories.map((memory) => memory.id);
      for (let index = next.length - 1; index > 0; index--) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
      }
      return next;
    });
  };

  const retry = () => {
    setLoadError(null);
    setLoading(true);
    setReload((value) => value + 1);
  };

  const memoryById = new Map(memories.map((memory) => [memory.id, memory]));
  const ordered =
    isShuffled && orderedIds.length > 0
      ? orderedIds.map((id) => memoryById.get(id)).filter((memory): memory is Memory => Boolean(memory))
      : sortMemories(memories, sort);

  const query = search.trim().toLowerCase();
  const visibleMemories = ordered.filter(
    (memory) => !query || (memory.title + " " + memory.caption).toLowerCase().includes(query),
  );
  const selectedIndex = visibleMemories.findIndex((memory) => memory.id === selectedMemory?.id);

  function stepMemory(direction: number) {
    if (!visibleMemories.length || editSaving || deleting) return;
    setIsEditing(false);
    setConfirmingDelete(false);
    setViewerError(null);
    setSelectedMemory(
      visibleMemories[(selectedIndex + direction + visibleMemories.length) % visibleMemories.length],
    );
  }

  return (
    <section className="memory-experience" aria-labelledby="memory-title">
      <header className="memory-experience__hero">
        <div className="memory-experience__hero-inner">
          <p className="garden-kicker">A place to come back to</p>
          <h1 id="memory-title">The memory room.</h1>
          <p>Every saved photograph holds a small part of a day. Open one, wander through, or add a new moment to keep.</p>
        </div>
      </header>

      <div className="memory-experience__main">
        <div className="memory-experience__toolbar">
          <span role="status">
            {loading
              ? "Gathering memories…"
              : `${visibleMemories.length} ${visibleMemories.length === 1 ? "memory" : "memories"}`}
          </span>

          <div className="memory-experience__controls">
            {memories.length > 0 && (
              <>
                <label className="keepsake-search">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Find a memory…"
                    aria-label="Search memories"
                  />
                </label>
                <label className="keepsake-sort">
                  Sort by{" "}
                  <select
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value === "oldest" ? "oldest" : "newest");
                      setIsShuffled(false);
                    }}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                </label>
              </>
            )}
            {visibleMemories.length > 1 && (
              <button type="button" className="quiet-action" onClick={shuffle}>
                <Shuffle size={15} /> Shuffle
              </button>
            )}
            {!dbUnavailable && (
              <button
                type="button"
                className="garden-button"
                aria-expanded={showUploader}
                aria-controls="memory-upload"
                disabled={submitting}
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setShowUploader((open) => !open);
                }}
              >
                {showUploader ? <X size={16} /> : <Plus size={16} />}
                {showUploader ? "Close" : "Add a memory"}
              </button>
            )}
          </div>
        </div>

        {showUploader && !dbUnavailable && (
          <form id="memory-upload" className="memory-uploader" onSubmit={uploadMemory}>
            <div className="memory-uploader__intro">
              <h2>Save a moment here.</h2>
              <p>Give your photograph a title and an optional note to keep beside it.</p>
            </div>
            <div className="memory-uploader__fields">
              <label>
                Memory title
                <input
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    setError(null);
                  }}
                  maxLength={120}
                  placeholder="A day to remember"
                  required
                />
              </label>
              <label>
                A little note
                <textarea
                  value={caption}
                  onChange={(event) => {
                    setCaption(event.target.value);
                    setError(null);
                  }}
                  maxLength={500}
                  rows={3}
                  placeholder="What do you remember about this day?"
                />
              </label>
              <label>
                Photograph
                <small>JPG, PNG, WebP, or GIF, up to 15 MB</small>
                <input
                  type="file"
                  accept={ACCEPTED_TYPES.join(",")}
                  required
                  onChange={(event) => {
                    setFile(event.target.files?.[0] || null);
                    setError(null);
                  }}
                />
              </label>
            </div>
            {previewUrl && (
              <div className="memory-uploader__preview">
                <Image unoptimized src={previewUrl} width={76} height={76} alt="Selected photograph preview" />
                <span>{file?.name}</span>
              </div>
            )}
            {error && (
              <p className="memory-experience__error" role="alert">
                {error}
              </p>
            )}
            <div className="memory-uploader__actions">
              <button type="button" className="quiet-action" onClick={closeUploader} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="garden-button" disabled={submitting}>
                <Upload size={16} /> {submitting ? uploadStage : "Save memory"}
              </button>
            </div>
          </form>
        )}

        {notice && (
          <p className="memory-experience__notice" role="status">
            {notice}
          </p>
        )}
        {error && !showUploader && (
          <p className="memory-experience__error" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <div className="memory-experience__empty" role="status">
            Gathering your memories…
          </div>
        ) : loadError ? (
          <div className="memory-experience__empty">
            <h2>Could not load the album.</h2>
            <p role="alert">{loadError}</p>
            <button type="button" className="garden-button" onClick={retry}>
              Try again
            </button>
          </div>
        ) : visibleMemories.length === 0 && query ? (
          <div className="memory-experience__empty">
            <h2>No matching memories.</h2>
            <p>Try a different word or clear your search to see every photograph.</p>
            <button type="button" className="garden-button" onClick={() => setSearch("")}>
              Clear search
            </button>
          </div>
        ) : visibleMemories.length === 0 ? (
          <div className="memory-experience__empty">
            <Images size={38} strokeWidth={1.4} aria-hidden="true" />
            <h2>This room is ready for its first photograph.</h2>
            <p>Add a moment worth remembering and it will stay saved here for future visits.</p>
            {!dbUnavailable && (
              <button type="button" className="garden-button" onClick={() => setShowUploader(true)}>
                Add the first memory <ArrowUpRight size={17} />
              </button>
            )}
          </div>
        ) : (
          <div className="memory-experience__grid">
            {visibleMemories.map((memory) => (
              <article key={memory.id} className="memory-experience__card">
                <button
                  type="button"
                  className="memory-experience__card-open"
                  onClick={() => openMemory(memory)}
                  aria-label={"Open memory: " + memory.title}
                >
                  <span className="memory-experience__image">
                    <Image
                      unoptimized={needsUnoptimizedImage(memory.imageUrl)}
                      src={memory.imageUrl}
                      alt={memory.caption || memory.title}
                      width={960}
                      height={1200}
                      sizes="(max-width: 768px) 46vw, (max-width: 1100px) 32vw, 380px"
                    />
                  </span>
                  <span className="memory-experience__card-bottom">
                    <span>
                      <strong>{memory.title}</strong>
                      <small>
                        {new Date(memory.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </small>
                    </span>
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </span>
                </button>
                <div className="memory-experience__card-actions">
                  <button
                    type="button"
                    className="memory-experience__card-action"
                    onClick={() => openMemoryForEdit(memory)}
                    aria-label={"Edit memory: " + memory.title}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="memory-experience__card-action"
                    onClick={() => openMemoryForDelete(memory)}
                    aria-label={"Delete memory: " + memory.title}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {selectedMemory && (
        <KeepsakeDialog
          className="memory-viewer"
          label={selectedMemory.title}
          onClose={closeViewer}
          onKeyDown={(event) => {
            if (
              isEditing ||
              event.target instanceof HTMLInputElement ||
              event.target instanceof HTMLTextAreaElement ||
              event.target instanceof HTMLSelectElement
            ) {
              return;
            }
            if (event.key === "ArrowLeft") stepMemory(-1);
            if (event.key === "ArrowRight") stepMemory(1);
          }}
        >
          <button
            type="button"
            onClick={closeViewer}
            className="memory-viewer__close"
            disabled={editSaving || deleting}
            aria-label="Close memory"
          >
            <X size={20} />
          </button>
          <div
            className={
              "memory-viewer__content" + (isEditing ? " memory-viewer__content--editing" : "")
            }
            onClick={(event) => event.stopPropagation()}
          >
            <div className="memory-viewer__image">
              <Image
                unoptimized={needsUnoptimizedImage(selectedMemory.imageUrl)}
                src={selectedMemory.imageUrl}
                alt={selectedMemory.title}
                fill
                sizes="90vw"
              />
            </div>
            {isEditing ? (
              <form className="memory-viewer__edit" onSubmit={saveEdit}>
                <label>
                  Memory title
                  <input
                    value={editTitle}
                    onChange={(event) => {
                      setEditTitle(event.target.value);
                      setViewerError(null);
                    }}
                    maxLength={120}
                    required
                  />
                </label>
                <label>
                  A little note
                  <textarea
                    value={editCaption}
                    onChange={(event) => {
                      setEditCaption(event.target.value);
                      setViewerError(null);
                    }}
                    maxLength={500}
                    rows={3}
                  />
                </label>
                {viewerError && (
                  <p className="memory-viewer__error" role="alert">
                    {viewerError}
                  </p>
                )}
                <div className="memory-viewer__edit-actions">
                  <button
                    type="button"
                    className="quiet-action"
                    disabled={editSaving}
                    onClick={() => {
                      setIsEditing(false);
                      setViewerError(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="garden-button" disabled={editSaving}>
                    {editSaving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h2>{selectedMemory.title}</h2>
                {selectedMemory.caption && <p>{selectedMemory.caption}</p>}
                {viewerError && (
                  <p className="memory-viewer__error" role="alert">
                    {viewerError}
                  </p>
                )}
                <div className="memory-viewer__admin">
                  {confirmingDelete ? (
                    <>
                      <span className="memory-viewer__confirm-text">
                        Delete this memory permanently?
                      </span>
                      <button
                        type="button"
                        className="memory-viewer__action memory-viewer__action--confirm"
                        disabled={deleting}
                        onClick={deleteMemory}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        {deleting ? "Deleting…" : "Confirm delete"}
                      </button>
                      <button
                        type="button"
                        className="memory-viewer__action"
                        disabled={deleting}
                        onClick={() => {
                          setConfirmingDelete(false);
                          setViewerError(null);
                        }}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="memory-viewer__action"
                        onClick={startEdit}
                      >
                        <Pencil size={15} aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="memory-viewer__action"
                        onClick={() => {
                          setConfirmingDelete(true);
                          setViewerError(null);
                        }}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
            <div className="memory-viewer__controls">
              <button
                type="button"
                onClick={() => stepMemory(-1)}
                disabled={visibleMemories.length < 2 || editSaving || deleting}
                aria-label="Previous memory"
              >
                <ChevronLeft size={21} />
              </button>
              <span aria-live="polite">
                {selectedIndex + 1} / {visibleMemories.length}
              </span>
              <button
                type="button"
                onClick={() => stepMemory(1)}
                disabled={visibleMemories.length < 2 || editSaving || deleting}
                aria-label="Next memory"
              >
                <ChevronRight size={21} />
              </button>
            </div>
          </div>
        </KeepsakeDialog>
      )}
    </section>
  );
}
