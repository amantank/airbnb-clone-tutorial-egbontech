"use client";
import { useEffect, useRef, useState } from "react";

// Poster paints first; the full-quality video is only requested after the page has loaded,
// so it never competes with the page itself. Skipped for reduced-motion and data-saver users.
export default function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = () => { v.src = src; v.play().catch(() => {}); };
    if (document.readyState === "complete") start();
    else { window.addEventListener("load", start, { once: true }); return () => window.removeEventListener("load", start); }
  }, [src]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${playing ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}
