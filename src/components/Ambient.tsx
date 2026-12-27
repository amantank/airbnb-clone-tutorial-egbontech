"use client";
import { useEffect, useRef } from "react";

// YouTube-style ambient glow: the hero video, shrunk to a tiny canvas (so upscaling blurs it for free),
// mirrored so its bottom edge continues below the video. Repaints a few times a second, only while on screen.
export default function Ambient({ poster }: { poster: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const draw = (src: CanvasImageSource) => { ctx.setTransform(1, 0, 0, -1, 0, c.height); ctx.drawImage(src, 0, 0, c.width, c.height); };
    const img = new Image();
    img.onload = () => draw(img);
    img.src = poster;

    let timer = 0;
    const tick = () => {
      const v = document.querySelector<HTMLVideoElement>("#hero video");
      if (v && v.readyState >= 2 && !v.paused) draw(v);
    };
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) timer = window.setInterval(tick, 330);
    });
    io.observe(c);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [poster]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-40 bottom-0 -z-10 overflow-hidden [mask-image:linear-gradient(to_bottom,black_60%,transparent)]">
      <canvas ref={ref} width={48} height={27} className="h-full w-full scale-110 blur-xl sm:blur-2xl" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-transparent" />
    </div>
  );
}
