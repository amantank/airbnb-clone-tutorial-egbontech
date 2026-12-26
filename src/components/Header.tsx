"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Transparent at the top of the hero, frosted once scrolled over it, page ivory everywhere else. Phones skip the blur and get a shorter bar.
export default function Header({ brand }: { brand: string }) {
  const pathname = usePathname();
  const [overHero, setOverHero] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) return setOverHero(false);
    const io = new IntersectionObserver(([e]) => setOverHero(e.isIntersecting), { rootMargin: "-56px 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, [pathname]);

  const link = `hidden sm:block transition ${overHero ? "text-white/80 hover:text-white" : "text-stone hover:text-ink"}`;
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter] duration-300 ${overHero ? (scrolled ? "bg-black/45 sm:bg-black/25 sm:backdrop-blur-md" : "bg-transparent") : "border-b border-ink/5 bg-ivory sm:bg-ivory/85 sm:backdrop-blur-xl"}`}>
      <nav className="mx-auto flex h-14 max-w-7xl sm:h-16 items-center justify-between px-5 md:px-10">
        <Link href="/" className={`font-serif text-xl tracking-wide sm:text-2xl transition ${overHero ? "text-white" : "text-ink"}`}>{brand}</Link>
        <div className="flex items-center gap-6 text-sm">
          <Link href="/villas" className={link}>Villas</Link>
          <Link href="/#contact" className={link}>Contact</Link>
          <Link href="/villas" className={`rounded-full px-4 py-1.5 text-xs transition sm:px-5 sm:py-2 sm:text-sm ${overHero ? "bg-white text-ink hover:bg-ivory" : "bg-ink text-ivory hover:bg-forest"}`}>Book a stay</Link>
        </div>
      </nav>
    </header>
  );
}
