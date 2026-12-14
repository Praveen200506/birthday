"use client";

import Image from "next/image";
import { needsUnoptimizedImage } from "@/lib/galleryImage";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, X, Images, Mail, Cake, BookOpen } from "lucide-react";
import KeepsakeDialog from "./KeepsakeDialog";
import { birthdayConfig } from "@/data/birthdayConfig";

type Props = { images: readonly string[] };
const featuredPhoto = "/portrait-garden.png";

export default function BirthdayHome({ images }: Props) {
  const homeRef = useRef<HTMLDivElement>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);
  const [memoryPhotos, setMemoryPhotos] = useState<string[]>([]);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const galleryPhotos = [...new Set([...images, ...memoryPhotos])];
  const allPhotos = [featuredPhoto, ...galleryPhotos];

  useEffect(() => {
    const root = homeRef.current;
    if (!root || !window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    root.classList.add("garden-motion-ready");
    const gallery = root.querySelector(".garden-gallery__grid");
    if (gallery) observer.observe(gallery);
    return () => observer.disconnect();
  }, [galleryPhotos.length, showAllPhotos]);

  useEffect(() => {
    let active = true;
    const loadUploadedPhotos = async () => {
      try {
        const response = await fetch("/api/memories", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (active && Array.isArray(data.memories)) {
          setMemoryPhotos(data.memories
            .map((memory: { imageUrl?: unknown }) => memory.imageUrl)
            .filter((url: unknown): url is string => typeof url === "string" && /^https?:\/\//.test(url)));
        }
      } catch {
        // The local photo album works even when the upload service is unavailable.
      }
    };
    loadUploadedPhotos();
    window.addEventListener("focus", loadUploadedPhotos);
    return () => { active = false; window.removeEventListener("focus", loadUploadedPhotos); };
  }, []);

  const chapters = [
    { href: "/memories", title: "Memory room", note: "Photographs worth keeping.", Icon: Images },
    { href: "/letter", title: "Your letter", note: "Something written just for you.", Icon: Mail },
    { href: "/surprise", title: "Birthday wish", note: "Five candles and a little surprise.", Icon: Cake },
    { href: "/blog", title: "The journal", note: "Stories and thoughts to revisit.", Icon: BookOpen },
  ];

  return (
    <div ref={homeRef} className="experience-home">
      <section className="garden-hero" aria-labelledby="birthday-title">
        <div className="garden-hero__inner">
          <div className="garden-hero__copy">
            <p className="garden-kicker">A little world made for you</p>
            <h1 id="birthday-title" className="garden-hero__title" aria-label="Happy birthday, Sharmila.">
              <span className="garden-hero__title-line">Happy</span>
              <span className="garden-hero__title-line">birthday,</span>
              <span className="garden-hero__title-line"><em>Sharmila.</em></span>
            </h1>
            <p className="garden-hero__description">{birthdayConfig.person.intro}</p>
            <div className="garden-hero__actions">
              <a href="#photographs" className="garden-button garden-button--light">Explore the photographs <ArrowDown size={18} aria-hidden="true" /></a>
              <Link href="/letter" className="garden-text-link garden-text-link--light">Read your letter <ArrowUpRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="garden-hero__visual">
            <button type="button" onClick={() => setSelectedPhoto(0)} aria-label="Open Sharmila's garden portrait" className="garden-hero__portrait">
              <Image src={featuredPhoto} alt="Sharmila standing in front of leafy plants at night" fill priority sizes="(max-width: 800px) 90vw, 40vw" className="garden-hero__photo" />
              <span className="garden-hero__photo-corner"><ArrowUpRight size={19} /></span>
            </button>
            <p className="garden-hero__caption">One familiar smile. A hundred stories around it.</p>
          </div>
        </div>
        <div className="garden-hero__bottom">
          <span>Made of moments, music, and good wishes</span>
          <a href="#photographs">Scroll to explore <ArrowDown size={15} aria-hidden="true" /></a>
        </div>
      </section>

      <nav className="home-chapters" aria-label="Explore the keepsake">
        <div className="home-chapters__inner">
          <p className="garden-kicker">Four little chapters</p>
          <h2>Where would you like to go?</h2>
          <div className="home-chapters__grid">{chapters.map(({ href, title, note, Icon }, index) => <Link href={href} key={href} className="home-chapter"><span className="home-chapter__top"><Icon size={24} strokeWidth={1.5} aria-hidden="true" /><span>0{index + 1}</span></span><strong>{title}</strong><small>{note}</small><ArrowUpRight className="home-chapter__arrow" size={19} aria-hidden="true" /></Link>)}</div>
        </div>
      </nav>

      <section className="garden-note" aria-labelledby="garden-note-title">
        <div className="garden-note__mark" aria-hidden="true">✳</div>
        <div className="garden-note__copy">
          <h2 id="garden-note-title">Some days are worth keeping close.</h2>
          <p>Here are a few photographs, a letter, and one small birthday surprise. Take your time and wander through.</p>
        </div>
        <span className="garden-note__signature">For Sharmila, with care.</span>
      </section>

      <section id="photographs" className="garden-gallery" aria-labelledby="photographs-title">
        <div className="garden-gallery__header">
          <div>
            <p className="garden-kicker garden-kicker--dark">The photo album</p>
            <h2 id="photographs-title">The little things we remember.</h2>
          </div>
          <Link className="garden-text-link" href="/memories">Visit the memory room <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
        <div className="garden-gallery__grid">
          {(showAllPhotos ? galleryPhotos : galleryPhotos.slice(0, 8)).map((src, index) => (
            <button type="button" className="garden-gallery__item" key={src} onClick={() => setSelectedPhoto(index + 1)} aria-label={"Open birthday photograph " + (index + 1)}>
              <Image src={src} alt={"A photograph from Sharmila's birthday album, number " + (index + 1)} fill unoptimized={needsUnoptimizedImage(src)} sizes="(max-width: 650px) 45vw, (max-width: 1100px) 30vw, 23vw" />
            </button>
          ))}
        </div>
        <div className="garden-gallery__footer">
          <span>Showing {showAllPhotos ? galleryPhotos.length : Math.min(8, galleryPhotos.length)} of {galleryPhotos.length} photographs</span>
          {galleryPhotos.length > 8 && <button type="button" className="garden-button" aria-expanded={showAllPhotos} onClick={() => setShowAllPhotos(value => !value)}>{showAllPhotos ? "Show fewer photos" : "Show all photos"}</button>}
          <Link href="/memories">See the memories <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="garden-paths" aria-labelledby="garden-paths-title">
        <div className="garden-paths__intro">
          <p className="garden-kicker">Keep exploring</p>
          <h2 id="garden-paths-title">There is more waiting for you.</h2>
        </div>
        <div className="garden-paths__list">
          <Link href="/letter"><span>A few words</span><strong>Read the letter</strong><ArrowUpRight size={24} aria-hidden="true" /></Link>
          <Link href="/surprise"><span>A little ritual</span><strong>Make a wish</strong><ArrowUpRight size={24} aria-hidden="true" /></Link>
          <Link href="/blog"><span>Stories to keep</span><strong>Open the journal</strong><ArrowUpRight size={24} aria-hidden="true" /></Link>
        </div>
      </section>
      <footer className="garden-footer"><span>Happy Birthday, Sharmila</span><span>Made with care</span><a href="https://sharmilakuna3001.vercel.app/">Visit the first website <ArrowUpRight size={14} aria-hidden="true" /></a></footer>

      {selectedPhoto !== null && allPhotos[selectedPhoto] && (
        <KeepsakeDialog className="garden-lightbox" label="Photograph viewer" onClose={() => setSelectedPhoto(null)} onKeyDown={event => {
          if (event.key === "ArrowRight") setSelectedPhoto(index => ((index ?? 0) + 1) % allPhotos.length);
          if (event.key === "ArrowLeft") setSelectedPhoto(index => ((index ?? 0) - 1 + allPhotos.length) % allPhotos.length);
        }}>
          <button type="button" className="garden-lightbox__close" onClick={() => setSelectedPhoto(null)} aria-label="Close photograph"><X size={21} /></button>
          <button type="button" className="garden-lightbox__previous" onClick={(event) => { event.stopPropagation(); setSelectedPhoto((selectedPhoto - 1 + allPhotos.length) % allPhotos.length); }} aria-label="Previous photograph">‹</button>
          <div className="garden-lightbox__image" onClick={(event) => event.stopPropagation()}>
            <Image src={allPhotos[selectedPhoto]} alt={"Birthday photograph " + (selectedPhoto + 1)} fill unoptimized={needsUnoptimizedImage(allPhotos[selectedPhoto])} sizes="90vw" />
          </div>
          <button type="button" className="garden-lightbox__next" onClick={(event) => { event.stopPropagation(); setSelectedPhoto((selectedPhoto + 1) % allPhotos.length); }} aria-label="Next photograph">›</button>
          <p className="garden-lightbox__count" aria-live="polite">{selectedPhoto + 1} / {allPhotos.length}</p>
        </KeepsakeDialog>
      )}
    </div>
  );
}
