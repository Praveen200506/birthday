"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Music2, VolumeX } from "lucide-react";
import { getAssetUrl } from "@/lib/assets";

const songs = {
  home: { src: getAssetUrl("music/hero.mp3"), label: "Birthday theme" },
  memories: { src: getAssetUrl("music/memories.mp3"), label: "Memory room" },
  letter: { src: getAssetUrl("music/memories.mp3"), label: "The letter" },
  surprise: { src: getAssetUrl("music/surprise.mp3"), label: "Birthday wish" },
  blog: { src: getAssetUrl("music/blog.mp3"), label: "The journal" },
} as const;
type SongKey = keyof typeof songs;

function songForPath(path: string): SongKey {
  if (path.startsWith("/memories")) return "memories";
  if (path.startsWith("/letter")) return "letter";
  if (path.startsWith("/surprise")) return "surprise";
  if (path.startsWith("/blog")) return "blog";
  return "home";
}

export default function GardenAudioPlayer() {
  const pathname = usePathname();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [playing, setPlaying] = useState(false);
  const song = songs[songForPath(pathname)];
  const prevSrcRef = useRef(song.src);

  useEffect(() => {
    const audio = audioRef.current;
    const srcChanged = song.src !== prevSrcRef.current;
    prevSrcRef.current = song.src;
    if (!audio || !enabled || !srcChanged) return;
    audio.load();
    void audio.play().catch(() => setPlaying(false));
  }, [song.src, enabled]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      setEnabled(true);
      void audio.play().catch(() => setPlaying(false));
    } else {
      setEnabled(false);
      audio.pause();
    }
  };

  return (
    <div className="site-audio site-audio--inline">
      <audio
        ref={audioRef}
        src={song.src}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause birthday music" : "Play birthday music"}
        aria-pressed={playing}
        title={playing ? "Pause music" : "Play music"}
      >
        <span className="site-audio__icon" aria-hidden="true">
          {playing ? <Music2 size={16} /> : <VolumeX size={16} />}
        </span>
        <span className="site-audio__label">
          <strong>{playing ? "Playing" : "Music"}</strong>
          <small>{song.label}</small>
        </span>
      </button>
    </div>
  );
}
