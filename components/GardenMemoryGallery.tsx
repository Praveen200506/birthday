"use client";

import Image from "next/image";
import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Plus, Shuffle, Upload, X } from "lucide-react";

type Memory = { id: string; title: string; caption: string; imageUrl: string; createdAt: string };
const MAX_IMAGE_SIZE = 15 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function GardenMemoryGallery() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [loading, setLoading] = useState(true);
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
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load memories.");
        if (!cancelled) setMemories(Array.isArray(data.memories) ? data.memories : []);
      })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "Unable to load memories."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { setOrderedIds(memories.map((memory) => memory.id)); }, [memories]);
  useEffect(() => {
    if (!file) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (!selectedMemory) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setSelectedMemory(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedMemory]);

  const closeUploader = useCallback(() => {
    setShowUploader(false);
    setTitle("");
    setCaption("");
    setFile(null);
    setError(null);
  }, []);

  const uploadMemory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!title.trim()) { setError("Give this memory a title."); return; }
    if (!file) { setError("Choose a photograph."); return; }
    if (!ACCEPTED_TYPES.includes(file.type)) { setError("Choose a JPG, PNG, WebP, or GIF image."); return; }
    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) { setError("Choose an image no larger than 15 MB."); return; }

    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const prepared = await fetch("/api/memories/upload-url", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, size: file.size }),
      });
      const upload = await prepared.json();
      if (!prepared.ok || !upload.success) throw new Error(upload.message || "Could not prepare upload.");
      const supabase = createClient(upload.supabaseUrl, upload.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { error: uploadError } = await supabase.storage.from(upload.bucket)
        .uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (uploadError) throw new Error("Could not upload the photograph. Please try again.");
      const response = await fetch("/api/memories", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), caption: caption.trim(), storagePath: upload.path }),
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.memory?.imageUrl) throw new Error(data.message || "Could not save this memory.");
      setMemories((current) => [data.memory as Memory, ...current]);
      closeUploader();
      setNotice("The new memory is in the room.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this memory.");
    } finally {
      setSubmitting(false);
    }
  };

  const shuffle = () => {
    setOrderedIds((current) => {
      const next = [...current];
      for (let index = next.length - 1; index > 0; index--) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
      }
      return next;
    });
  };
  const memoryById = new Map(memories.map((memory) => [memory.id, memory]));
  const visibleMemories = orderedIds.map((id) => memoryById.get(id)).filter((memory): memory is Memory => Boolean(memory));

  return (
    <section className="memory-experience" aria-labelledby="memory-title">
      <header className="memory-experience__hero">
        <div className="memory-experience__hero-inner">
          <p className="garden-kicker">A place to come back to</p>
          <h1 id="memory-title">The memory room.</h1>
          <p>Every photograph holds a small part of a day. Open one, linger a while, or add another.</p>
        </div>
      </header>
      <div className="memory-experience__main">
        <div className="memory-experience__toolbar">
          <span>{loading ? "Gathering photographs" : visibleMemories.length === 1 ? "1 memory" : visibleMemories.length + " memories"}</span>
          <div>
            {visibleMemories.length > 1 && <button type="button" onClick={shuffle}><Shuffle size={16} /> Shuffle</button>}
            <button type="button" className="garden-button" onClick={() => { setError(null); setNotice(null); setShowUploader((open) => !open); }}>
              {showUploader ? <X size={17} /> : <Plus size={17} />} {showUploader ? "Close" : "Add a memory"}
            </button>
          </div>
        </div>

        {showUploader && (
          <form className="memory-uploader" onSubmit={uploadMemory}>
            <div className="memory-uploader__intro">
              <h2>Save a moment here.</h2>
              <p>Give your photograph a name. You can add a short note if you like.</p>
            </div>
            <div className="memory-uploader__fields">
              <label>Memory title <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="A day to remember" required /></label>
              <label>A little note <textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={500} rows={3} placeholder="What do you remember about this day?" /></label>
              <label>Photograph <small>JPG, PNG, WebP, or GIF, up to 15 MB</small><input type="file" accept={ACCEPTED_TYPES.join(",")} required onChange={(event) => { setFile(event.target.files?.[0] || null); setError(null); }} /></label>
            </div>
            {previewUrl && <div className="memory-uploader__preview"><Image unoptimized src={previewUrl} width={80} height={80} alt="Selected photograph preview" /><span>{file?.name}</span></div>}
            {error && <p className="memory-experience__error" role="alert">{error}</p>}
            <div className="memory-uploader__actions">
              <button type="button" onClick={closeUploader} disabled={submitting}>Cancel</button>
              <button type="submit" className="garden-button" disabled={submitting}><Upload size={16} /> {submitting ? "Saving…" : "Save memory"}</button>
            </div>
          </form>
        )}
        {notice && <p className="memory-experience__notice" role="status">{notice}</p>}
        {error && !showUploader && <p className="memory-experience__error" role="alert">{error}</p>}

        {loading ? <div className="memory-experience__empty" role="status">Gathering your memories…</div> : visibleMemories.length === 0 ? (
          <div className="memory-experience__empty">
            <span aria-hidden="true">✳</span>
            <h2>This room is ready for its first photograph.</h2>
            <p>Add a moment worth remembering and it will be here when you return.</p>
            <button type="button" className="garden-button" onClick={() => setShowUploader(true)}>Add the first memory <ArrowUpRight size={18} /></button>
          </div>
        ) : (
          <div className="memory-experience__grid">
            {visibleMemories.map((memory) => (
              <button type="button" key={memory.id} className="memory-experience__card" onClick={() => setSelectedMemory(memory)} aria-label={"Open memory: " + memory.title}>
                <span className="memory-experience__image"><Image unoptimized src={memory.imageUrl} alt="" fill sizes="(max-width: 700px) 90vw, (max-width: 1000px) 45vw, 30vw" /></span>
                <span className="memory-experience__card-bottom"><strong>{memory.title}</strong><ArrowUpRight size={19} aria-hidden="true" /></span>
              </button>
            ))}
          </div>
        )}
      </div>
      {selectedMemory && (
        <div className="memory-viewer" role="dialog" aria-modal="true" aria-label={selectedMemory.title} onClick={() => setSelectedMemory(null)}>
          <button type="button" onClick={() => setSelectedMemory(null)} className="memory-viewer__close" aria-label="Close memory"><X size={21} /></button>
          <div className="memory-viewer__content" onClick={(event) => event.stopPropagation()}>
            <div className="memory-viewer__image"><Image unoptimized src={selectedMemory.imageUrl} alt={selectedMemory.title} fill sizes="90vw" /></div>
            <h2>{selectedMemory.title}</h2>
            {selectedMemory.caption && <p>{selectedMemory.caption}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
