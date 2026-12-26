import Link from "next/link";
import { listVillas, type Villa } from "@/lib/db";
import { BRAND, TAGLINE, money } from "@/lib/config";
import VillaCard, { PLACEHOLDER } from "@/components/VillaCard";
import SearchBar from "@/components/SearchBar";
import HeroVideo from "@/components/HeroVideo";

export const dynamic = "force-dynamic";

const HERO_VIDEO = "/videos/udaipur-hero.mp4"; // original 1080p60 stream, untouched (only audio removed)
const HERO_POSTER = "/images/hero-video-poster.jpg";

const STEPS = [
  ["Find your villa", "Search by destination, dates and group size. Only villas free on your dates are shown."],
  ["Request to book", "Send your details in a minute. Nothing is charged online."],
  ["We confirm personally", "Our team confirms availability, shares payment details and plans your arrival."],
];

const PROMISES = [
  ["Private & exclusive", "Every villa is yours alone — no shared pools, no shared walls."],
  ["Personally inspected", "Each home is chosen and checked by our own team before it is listed."],
  ["A real person, always", "Your request goes straight to our reservations team, not a call centre."],
];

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
      <section id="hero" className="relative -mt-16">
        <div className="relative flex min-h-[100svh] items-center">
          <HeroVideo src={HERO_VIDEO} poster={HERO_POSTER} />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/60" />
          <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-28 text-center text-ivory md:px-10 md:pb-24 md:pt-24">
            <p className="text-xs uppercase tracking-[0.35em] text-ivory/80">Udaipur · Rajasthan</p>
            <h1 className="mx-auto mt-4 max-w-3xl font-serif text-5xl leading-[1.05] md:text-7xl">{TAGLINE}</h1>
            <p className="mx-auto mt-5 max-w-xl text-ivory/85">Handpicked private villas in the City of Lakes, with pools, gardens and space for everyone.</p>
            <div className="mx-auto mt-10 max-w-5xl text-left">
              <SearchBar locations={places.map((p) => p.name)} />
            </div>
          </div>
        </div>
      </section>

      {/* Showcase: stats in glass pills over a slow, endless strip of villa photos with frosted captions. */}
      <section className="relative overflow-hidden bg-forest py-14 text-white md:py-20">
        <div className="mx-auto grid max-w-5xl grid-cols-3 gap-2 px-5 sm:gap-4 md:px-10">
          {[[villas.length, "Private villas"], places.length === 1 ? [places[0].name.split(",")[0], "Destination"] : [places.length, "Destinations"], ["24/7", "Guest support"]].map(([n, l]) => (
            <div key={l as string} className="rounded-2xl border border-white/10 bg-white/[0.06] px-2 py-4 text-center backdrop-blur-md sm:py-5">
              <p className="font-serif text-3xl md:text-4xl">{n}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-white/60 sm:text-xs sm:tracking-[0.18em]">{l}</p>
            </div>
          ))}
        </div>
        {slides.length > 0 && (
          <div className="group mt-12 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] motion-reduce:overflow-x-auto">
            <div className="flex w-max animate-[marquee_60s_linear_infinite] gap-5 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
              {[...slides, ...slides].map((s, i) => (
                <Link key={i} href={`/villas/${s.v._id}`} aria-hidden={i >= slides.length} tabIndex={i >= slides.length ? -1 : undefined}
                  className="group/card relative h-72 w-60 flex-none overflow-hidden rounded-2xl bg-ink sm:h-96 sm:w-80">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.photo} alt={i < slides.length ? s.v.name : ""} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover/card:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/15 bg-black/30 px-4 py-3 backdrop-blur-xl">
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
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photo || "/images/villas/house-of-tree-1.jpg"} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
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

      <section id="how" className="bg-forest text-ivory">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">How it works</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl">Booking a villa, simplified</h2>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {STEPS.map(([t, d], i) => (
              <div key={t}>
                <p className="flex h-12 w-12 items-center justify-center rounded-full border border-gold font-serif text-xl text-gold">{i + 1}</p>
                <h3 className="mt-5 font-serif text-2xl">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="experience" className="scroll-mt-16 bg-sand/60">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Why {BRAND}</p>
          <h2 className="mt-3 max-w-2xl font-serif text-4xl md:text-5xl">Effortless from the first message to the last morning</h2>
          <div className="mt-14 grid gap-12 md:grid-cols-3">
            {PROMISES.map(([t, d], i) => (
              <div key={t} className="border-t border-ink/15 pt-6">
                <p className="font-serif text-xl text-gold">0{i + 1}</p>
                <h3 className="mt-2 font-serif text-2xl">{t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-stone">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
