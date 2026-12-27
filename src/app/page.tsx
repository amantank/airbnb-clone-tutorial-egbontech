import Link from "next/link";
import Image from "next/image";
import { listVillas, type Villa } from "@/lib/db";
import { BRAND, TAGLINE, money } from "@/lib/config";
import VillaCard, { PLACEHOLDER } from "@/components/VillaCard";
import SearchBar from "@/components/SearchBar";
import HeroVideo from "@/components/HeroVideo";
import Ambient from "@/components/Ambient";

export const dynamic = "force-dynamic";

const HERO_VIDEO = "/videos/udaipur-hero.mp4"; // original 1080p60 stream, untouched (only audio removed)
const HERO_VIDEO_MOBILE = "/videos/udaipur-hero-mobile.mp4"; // 720p30 copy for phones: a fraction of the data and decode work
const HERO_POSTER = "/images/hero-video-poster.jpg";

// Destinations derived from the villas themselves, so they update as villas are added from Telegram.
function destinations(villas: Villa[]) {
  const map = new Map<string, { count: number; photo?: string }>();
  for (const v of villas) {
    const d = map.get(v.location) ?? { count: 0, photo: v.photos[0] };
    d.count++;
    map.set(v.location, d);
  }
  return [...map].map(([name, d]) => ({ name, ...d }));
}

export default async function Home() {
  const villas = await listVillas();
  const places = destinations(villas);
  // Two photos per villa, interleaved so the strip alternates between homes.
  const slides = [0, 1].flatMap((k) => villas.filter((v) => k === 0 || v.photos[k]).map((v) => ({ v, photo: v.photos[k] || PLACEHOLDER })));
  return (
    <>
      {/* -mt-16 pulls the hero under the fixed header so it shows through the transparent bar. */}
      <section id="hero" className="relative z-10 -mt-16">
        <div className="relative flex min-h-[100svh] items-center">
          {/* Media fades out at the bottom so the ambient glow below shows through: no hard edge. */}
          <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_calc(100%-160px),transparent)]">
            <HeroVideo src={HERO_VIDEO} mobileSrc={HERO_VIDEO_MOBILE} poster={HERO_POSTER} />
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/60" />
          </div>
          <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-28 text-center text-ivory md:px-10 md:pb-24 md:pt-24">
            <p className="text-[10px] uppercase tracking-[0.3em] text-ivory/80 sm:text-xs sm:tracking-[0.35em]">Udaipur · Rajasthan</p>
            <h1 className="mx-auto mt-3 max-w-3xl font-serif text-[2.5rem] leading-[1.05] sm:mt-4 sm:text-5xl md:text-7xl">{TAGLINE}</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm text-ivory/85 sm:mt-5 sm:text-base">Handpicked private villas in the City of Lakes, with pools, gardens and space for everyone.</p>
            <div className="mx-auto mt-10 max-w-5xl text-left">
              <SearchBar locations={places.map((p) => p.name)} />
            </div>
          </div>
        </div>
      </section>

      {/* Showcase: a slow, endless strip of villa photos with frosted captions. */}
      <section className="relative isolate pt-14 pb-24 text-white md:pt-20 md:pb-32">
        <Ambient poster={HERO_POSTER} />
        {slides.length > 0 && (
          <div className="group overflow-hidden motion-reduce:overflow-x-auto">
            <div className="flex w-max animate-[marquee_60s_linear_infinite] gap-5 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
              {[...slides, ...slides].map((s, i) => (
                <Link key={i} href={`/villas/${s.v._id}`} aria-hidden={i >= slides.length} tabIndex={i >= slides.length ? -1 : undefined}
                  className="group/card relative h-72 w-60 flex-none overflow-hidden rounded-2xl bg-ink sm:h-96 sm:w-80">
                  <Image src={s.photo} alt={i < slides.length ? s.v.name : ""} fill sizes="(min-width: 640px) 320px, 240px" className="h-full w-full object-cover transition duration-700 group-hover/card:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/15 bg-black/50 px-4 py-3 sm:bg-black/30 sm:backdrop-blur-xl">
                    <p className="font-serif text-xl leading-tight">{s.v.name}</p>
                    <p className="mt-0.5 text-xs text-white/75">Up to {s.v.guests} guests · {money(s.v.price)} / night</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Only worth a section once there is a choice of destinations. */}
      {places.length > 1 && (
        <section className="mx-auto max-w-7xl px-5 pt-24 md:px-10">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Destinations</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl">Where would you like to go?</h2>
          <div className="mt-10 flex snap-x gap-5 overflow-x-auto pb-4">
            {places.map((p) => (
              <Link key={p.name} href={`/villas?location=${encodeURIComponent(p.name)}`} className="group relative h-80 w-64 flex-none snap-start overflow-hidden rounded-xl bg-sand">
                <Image src={p.photo || PLACEHOLDER} alt="" fill sizes="256px" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <div className="absolute bottom-0 p-5 text-ivory">
                  <p className="font-serif text-2xl">{p.name}</p>
                  <p className="text-sm text-ivory/80">{p.count} villa{p.count > 1 ? "s" : ""}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="villas" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-gold">The Collection</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl">Homes worth travelling for</h2>
          </div>
          <Link href="/villas" className="rounded-full border border-ink px-6 py-2.5 text-sm hover:bg-ink hover:text-ivory">View all villas</Link>
        </div>
        {villas.length ? (
          <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {villas.slice(0, 6).map((v) => <VillaCard key={v._id} v={v} />)}
          </div>
        ) : (
          <p className="mt-10 text-stone">New villas are being added. Please check back soon.</p>
        )}
      </section>

    </>
  );
}
