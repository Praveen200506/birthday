"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUpRight, BookOpen, Cake, Images, Mail, Sparkles, X } from "lucide-react";
import { birthdayConfig } from "@/data/birthdayConfig";
import type { AlbumPhoto } from "@/lib/heroPhotos";
import { needsUnoptimizedImage } from "@/lib/galleryImage";
import KeepsakeDialog from "./KeepsakeDialog";

type Props = { photos: readonly AlbumPhoto[] };

const featuredPhoto: AlbumPhoto = {
  id: "featured-portrait",
  src: "/portrait-garden.png",
  width: 640,
  height: 656,
  collection: "highlights",
  title: "One familiar smile",
  caption: "A hundred quiet stories around it.",
};

export default function BirthdayHome({ photos }: Props) {
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);
  const [uploadedPhotos, setUploadedPhotos] = useState<AlbumPhoto[]>([]);

  const seenSrcs = new Set<string>(photos.map((photo) => photo.src));
  const mergedUploaded = uploadedPhotos.filter((item) => !seenSrcs.has(item.src));
  const galleryPhotos: AlbumPhoto[] = [...photos, ...mergedUploaded];
  const allPhotos: AlbumPhoto[] = [featuredPhoto, ...galleryPhotos];

  useEffect(() => {
    let active = true;
    const loadUploadedPhotos = async () => {
      try {
        const response = await fetch("/api/memories", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (active && Array.isArray(data.memories)) {
          setUploadedPhotos(
            data.memories
              .filter(
                (memory: { imageUrl?: unknown }) =>
                  typeof memory.imageUrl === "string" && /^https?:\/\//.test(memory.imageUrl),
              )
              .map((memory: { id: string; title?: string; caption?: string; imageUrl: string }) => ({
                id: `uploaded-${memory.id}`,
                src: memory.imageUrl,
                width: 960,
                height: 1200,
                collection: "memories" as const,
                title: memory.title || "Added memory",
                caption: memory.caption || undefined,
              })),
          );
        }
      } catch {
        // Local album photographs remain available even if remote memories fail to load.
      }
    };
    loadUploadedPhotos();
    window.addEventListener("focus", loadUploadedPhotos);
    return () => {
      active = false;
      window.removeEventListener("focus", loadUploadedPhotos);
    };
  }, []);

  const chapters = [
    { href: "/memories", title: "Memory room", note: "Curated moments & space to add more.", Icon: Images },
    { href: "/letter", title: "Your letter", note: "Unfold something written for you.", Icon: Mail },
    { href: "/surprise", title: "Birthday wish", note: "Five glowing candles to blow out.", Icon: Cake },
    { href: "/blog", title: "The journal", note: "Stories and thoughts to revisit.", Icon: BookOpen },
  ];

  const activePhoto = selectedPhoto !== null ? allPhotos[selectedPhoto] : null;

  return (
    <div className="experience-home">
      <section className="garden-hero" aria-labelledby="birthday-title">
        <div className="ambient-layer" aria-hidden="true">
          <div className="ambient-bloom ambient-bloom--lavender" />
          <div className="ambient-bloom ambient-bloom--blush" />
          <Sparkles className="ambient-sparkle ambient-sparkle--one" size={18} />
          <Sparkles className="ambient-sparkle ambient-sparkle--two" size={14} />
          <Sparkles className="ambient-sparkle ambient-sparkle--three" size={16} />
        </div>

        <div className="garden-hero__inner">
          <div className="garden-hero__copy">
            <p className="garden-kicker">{birthdayConfig.person.eyebrow}</p>
            <h1 id="birthday-title" className="garden-hero__title">
              Happy birthday, <em>Sharmila.</em>
            </h1>
            <p className="garden-hero__description">{birthdayConfig.person.intro}</p>
            <div className="garden-hero__actions">
              <a href="#photographs" className="garden-button">
                See all {allPhotos.length} photographs <ArrowDown size={17} aria-hidden="true" />
              </a>
              <Link href="/letter" className="garden-text-link">
                Open your letter <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="garden-hero__visual">
            <button
              type="button"
              onClick={() => setSelectedPhoto(0)}
              aria-label="Open Sharmila's featured garden portrait"
              className="garden-hero__portrait"
            >
              <Image
                src={featuredPhoto.src}
                alt="Sharmila standing in front of leafy plants at night"
                fill
                priority
                sizes="(max-width: 768px) 92vw, 460px"
                className="garden-hero__photo"
              />
              <span className="garden-hero__photo-corner" aria-hidden="true">
                <ArrowUpRight size={18} />
              </span>
            </button>
            <p className="garden-hero__caption">One familiar smile. A hundred stories around it.</p>
          </div>
        </div>

        <div className="garden-hero__bottom">
          <span>Made of moments, music, and good wishes</span>
          <a href="#photographs">
            Scroll to the album <ArrowDown size={15} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className="garden-note" aria-labelledby="garden-note-title">
        <div className="garden-note__mark" aria-hidden="true">
          <Sparkles size={22} />
        </div>
        <div className="garden-note__copy">
          <h2 id="garden-note-title">Some days are worth keeping close.</h2>
          <p>
            Every laugh, every candid frame, one heartfelt letter, and five little birthday flames waiting just for you.
          </p>
        </div>
        <span className="garden-note__signature">{birthdayConfig.person.signature}</span>
      </section>

      <section id="photographs" className="garden-gallery" aria-labelledby="photographs-title">
        <div className="garden-gallery__header">
          <div>
            <p className="garden-kicker">The complete photo album</p>
            <h2 id="photographs-title">Every single frame, nothing left out.</h2>
            <p className="garden-gallery__sub">
              Showing all {galleryPhotos.length} photographs across our moments together. Tap any frame to view closely.
            </p>
          </div>
          <Link className="garden-text-link" href="/memories">
            Visit the memory room <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>

        <div className="garden-gallery__masonry">
          {galleryPhotos.map((photo, index) => (
            <button
              type="button"
              className="garden-gallery__tile"
              key={photo.id}
              onClick={() => setSelectedPhoto(index + 1)}
              aria-label={`Open photograph ${index + 1}: ${photo.title}`}
            >
              <Image
                src={photo.src}
                alt={photo.caption ? `${photo.title} — ${photo.caption}` : `Photograph ${index + 1} from Sharmila's birthday album`}
                width={photo.width}
                height={photo.height}
                unoptimized={needsUnoptimizedImage(photo.src)}
                sizes="(max-width: 768px) 46vw, (max-width: 1100px) 30vw, 24vw"
              />
              {photo.caption && <span className="garden-gallery__tile-caption">{photo.title}</span>}
            </button>
          ))}
        </div>

        <div className="garden-gallery__footer">
          <span>
            {allPhotos.length} photographs total (including the featured portrait)
          </span>
          <Link className="garden-text-link" href="/memories">
            Add a new memory <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="garden-paths" aria-labelledby="garden-paths-title">
        <div className="garden-paths__intro">
          <p className="garden-kicker">Continue your birthday walk</p>
          <h2 id="garden-paths-title">Four places waiting for you.</h2>
        </div>
        <div className="garden-paths__list">
          {chapters.map(({ href, title, note, Icon }) => (
            <Link key={href} href={href}>
              <span className="garden-paths__icon">
                <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div>
                <strong>{title}</strong>
                <span className="mt-1 block">{note}</span>
              </div>
              <ArrowUpRight className="garden-paths__arrow" size={20} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <footer className="garden-footer">
        <span>Happy Birthday, Sharmila · Made with care</span>
        <a href="https://sharmilakuna3001.vercel.app/" target="_blank" rel="noopener noreferrer">
          Visit the first website <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </footer>

      {selectedPhoto !== null && activePhoto && (
        <KeepsakeDialog
          className="garden-lightbox"
          label="Photograph viewer"
          onClose={() => setSelectedPhoto(null)}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") setSelectedPhoto((index) => ((index ?? 0) + 1) % allPhotos.length);
            if (event.key === "ArrowLeft")
              setSelectedPhoto((index) => ((index ?? 0) - 1 + allPhotos.length) % allPhotos.length);
          }}
        >
          <button
            type="button"
            className="garden-lightbox__close"
            onClick={() => setSelectedPhoto(null)}
            aria-label="Close photograph"
          >
            <X size={20} />
          </button>
          <button
            type="button"
            className="garden-lightbox__previous"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedPhoto((selectedPhoto - 1 + allPhotos.length) % allPhotos.length);
            }}
            aria-label="Previous photograph"
          >
            ‹
          </button>
          <div className="garden-lightbox__image" onClick={(event) => event.stopPropagation()}>
            <Image
              src={activePhoto.src}
              alt={activePhoto.caption ? `${activePhoto.title} — ${activePhoto.caption}` : `Birthday photograph ${selectedPhoto + 1}`}
              fill
              unoptimized={needsUnoptimizedImage(activePhoto.src)}
              sizes="90vw"
            />
          </div>
          <button
            type="button"
            className="garden-lightbox__next"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedPhoto((selectedPhoto + 1) % allPhotos.length);
            }}
            aria-label="Next photograph"
          >
            ›
          </button>
          <p className="garden-lightbox__meta" aria-live="polite">
            {activePhoto.caption ? activePhoto.caption : activePhoto.title}
            <span>
              {selectedPhoto + 1} / {allPhotos.length}
            </span>
          </p>
        </KeepsakeDialog>
      )}
    </div>
  );
}
