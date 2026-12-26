"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Transparent at the top of the hero, frosted once scrolled over it, dark ink glass everywhere else (matches the search bars).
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
    const io = new IntersectionObserver(([e]) => setOverHero(e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, [pathname]);

  const link = "hidden sm:block text-white/80 transition hover:text-white";
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter] duration-300 ${overHero ? (scrolled ? "bg-black/25 backdrop-blur-md" : "bg-transparent") : "border-b border-white/10 bg-ink/90 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.5)] backdrop-blur-md"}`}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-10">
        <Link href="/" className="font-serif text-2xl tracking-wide text-white">{brand}</Link>
        <div className="flex items-center gap-6 text-sm">
          <Link href="/villas" className={link}>Villas</Link>
          <Link href="/#how" className={link}>How it works</Link>
          <Link href="/#contact" className={link}>Contact</Link>
          <Link href="/villas" className="rounded-full bg-white px-5 py-2 text-ink transition hover:bg-ivory">Book a stay</Link>
        </div>
      </nav>
    </header>
  );
}
