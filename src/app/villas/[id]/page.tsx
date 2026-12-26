import { notFound } from "next/navigation";
import { blockedRanges, getVilla } from "@/lib/db";
import type { Metadata } from "next";
import { BRAND, money } from "@/lib/config";
import { PLACEHOLDER } from "@/components/VillaCard";
import Gallery from "@/components/Gallery";
import SearchBar from "@/components/SearchBar";
import type { IconType } from "react-icons";
import { LuBadgeCheck, LuBath, LuCar, LuCheck, LuChefHat, LuConciergeBell, LuFlame, LuHouse, LuMapPin, LuShieldCheck, LuSnowflake, LuSofa, LuSparkles, LuTrees, LuTv, LuUtensils, LuWaves, LuWifi } from "react-icons/lu";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | undefined>>;

// Title and preview image for links shared on WhatsApp and social apps.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const v = await getVilla((await params).id);
  if (!v || v.hidden) return {};
  const description = `${v.bedrooms} bedrooms · up to ${v.guests} guests · ${v.location}`;
  return { title: `${v.name} · ${BRAND}`, description, openGraph: { title: v.name, description, images: v.photos.slice(0, 1) } };
}

export default async function VillaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const v = await getVilla((await params).id);
  const q = await searchParams;
  if (!v || v.hidden) notFound();
  const blocked = (await blockedRanges(v._id)).map(({ checkIn, checkOut }) => ({ checkIn, checkOut }));
  const photos = v.photos.length ? v.photos : [PLACEHOLDER];

  const checkRule = v.rules?.find((r) => /^check-in/i.test(r));
  const rules = (v.rules ?? []).filter((r) => r !== checkRule);

  return (
    <div className="mx-auto max-w-5xl px-5 pb-12 pt-6 md:px-10 md:pt-10">
      {/* Title block: name, then one quiet line of facts (as on the big listing sites). */}
      <h1 className="font-serif text-4xl leading-tight md:text-5xl">{v.name}</h1>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-stone"><LuMapPin className="shrink-0" /> {v.location}</p>

      <Gallery name={v.name} photos={photos} videos={v.videos} />

      <div className="mx-auto mt-6 max-w-3xl md:mt-10">
        <Section first>
          <h2 className="text-xl font-semibold tracking-tight md:text-2xl">Entire villa in {v.location.split(",")[0]}</h2>
          <p className="mt-1 text-[15px] text-stone">{[`${v.guests} guests`, `${v.bedrooms} bedroom${v.bedrooms === 1 ? "" : "s"}`, `${v.bathrooms} bath${v.bathrooms === 1 ? "" : "s"}`].join(" · ")}</p>
          <p className="mt-3 text-[15px]"><span className="font-semibold">{money(v.price)}</span> <span className="text-stone">night · taxes extra</span></p>
        </Section>

        <Section>
          <div className="flex items-center gap-4">
            <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-lg text-ivory">{BRAND.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
            <div><p className="font-medium">Hosted by {BRAND}</p><p className="text-sm text-stone">Local team in {v.location.split(",")[0]} · Replies within hours</p></div>
          </div>
        </Section>

        <Section>
          <ul className="space-y-5">
            {HIGHLIGHTS.map(([Icon, t, d]) => (
              <li key={t} className="flex gap-4">
                <Icon className="mt-0.5 shrink-0 text-2xl text-ink" aria-hidden />
                <div><p className="font-medium">{t}</p><p className="text-sm text-stone">{d}</p></div>
              </li>
            ))}
          </ul>
        </Section>

        {v.description && (
          <Section>
            <h2 className={H2}>About this villa</h2>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-ink/80">{v.description}</p>
          </Section>
        )}

        {v.amenities.length > 0 && (
          <Section>
            <h2 className={H2}>What this place offers</h2>
            <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {v.amenities.map((a) => {
                const Icon = amenityIcon(a);
                return <li key={a} className="flex items-center gap-4 text-[15px]"><Icon className="shrink-0 text-xl text-ink/70" aria-hidden /> {a}</li>;
              })}
            </ul>
          </Section>
        )}

        <Section>
          <h2 className={H2}>Where you&apos;ll be</h2>
          <p className="mt-1 text-[15px] text-stone">{v.location}</p>
          {/* Area map only (no exact pin); the address is shared after confirmation. Lazy so it costs nothing until scrolled to. */}
          <iframe title={`Map of ${v.location}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(v.location)}&z=11&output=embed`}
            className="mt-4 h-64 w-full rounded-xl border-0 bg-sand md:h-80" />
        </Section>

        <Section>
          <h2 className={H2}>Things to know</h2>
          <div className="mt-5 grid gap-8 text-sm sm:grid-cols-3">
            <div>
              <p className="font-medium">House rules</p>
              <ul className="mt-2 space-y-2 text-stone">{(rules.length ? rules : ["Shared on request"]).map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <div>
              <p className="font-medium">Check-in &amp; check-out</p>
              <ul className="mt-2 space-y-2 text-stone">
                {(checkRule ? checkRule.split("·").map((x) => x.trim()) : ["Times confirmed with your booking"]).map((r) => <li key={r}>{r}</li>)}
                <li>Self-arrival with our host on call</li>
              </ul>
            </div>
            <div>
              <p className="font-medium">Location</p>
              <ul className="mt-2 space-y-2 text-stone">
                <li>{v.location}</li>
                <li>Exact address shared once your booking is confirmed</li>
              </ul>
            </div>
          </div>
        </Section>
      </div>

      {/* Same expanding bar as the home page, booking this villa, always docked to the bottom; Reserve unfolds the booking form. */}
      <SearchBar compact locations={[v.location]} values={q} villa={{ id: v._id, name: v.name, price: v.price, maxGuests: v.guests, blocked }} />
    </div>
  );
}

const H2 = "text-xl font-semibold tracking-tight md:text-2xl";

function Section({ first, children }: { first?: boolean; children: React.ReactNode }) {
  return <section className={`py-6 md:py-8 ${first ? "pt-0 md:pt-0" : "border-t border-ink/10"}`}>{children}</section>;
}

const HIGHLIGHTS = [
  [LuHouse, "The whole villa is yours", "No shared pools, gardens or walls with other guests."],
  [LuBadgeCheck, "Personally inspected", "Chosen and checked by our own team before it is listed."],
  [LuConciergeBell, "A real host, always", "Your request goes straight to our reservations team, not a call centre."],
] as const;

// Picks an icon by keyword so amenities added from Telegram get a sensible one too.
const AMENITY_ICONS: [RegExp, IconType][] = [
  [/pool|slide|waterfall/i, LuWaves], [/chef|kitchen|cook/i, LuChefHat], [/dining|breakfast/i, LuUtensils],
  [/living|verandah|seating/i, LuSofa], [/parking|car/i, LuCar], [/air|ac\b|condition/i, LuSnowflake],
  [/lawn|garden|terrace/i, LuTrees], [/bonfire|fire/i, LuFlame], [/jacuzzi|bath/i, LuBath],
  [/wifi|internet/i, LuWifi], [/tv/i, LuTv], [/24\/7|service|housekeep/i, LuConciergeBell],
  [/power|backup/i, LuSparkles], [/essential/i, LuShieldCheck],
];
const amenityIcon = (a: string) => AMENITY_ICONS.find(([re]) => re.test(a))?.[1] ?? LuCheck;
