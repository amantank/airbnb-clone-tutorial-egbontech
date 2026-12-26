import { notFound } from "next/navigation";
import { blockedRanges, getVilla } from "@/lib/db";
import type { Metadata } from "next";
import { BRAND, CONTACT, money } from "@/lib/config";
import { PLACEHOLDER } from "@/components/VillaCard";
import Gallery from "@/components/Gallery";
import SearchBar from "@/components/SearchBar";
import type { IconType } from "react-icons";
import { LuBadgeCheck, LuBath, LuCar, LuCheck, LuChefHat, LuClipboardList, LuConciergeBell, LuDoorOpen, LuFlame, LuMapPin, LuMessageSquare, LuShieldCheck, LuSnowflake, LuSofa, LuSparkles, LuTrees, LuTv, LuUtensils, LuWaves, LuWifi } from "react-icons/lu";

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
  const city = v.location.split(",")[0];
  const pool = v.amenities.find((a) => /pool/i.test(a));
  const wa = CONTACT.whatsapp && `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`;
  const contact = wa || (CONTACT.email && `mailto:${CONTACT.email}`) || (CONTACT.phone && `tel:${CONTACT.phone}`);
  const initials = BRAND.split(" ").map((w) => w[0]).join("").slice(0, 2);
  const booking = { id: v._id, name: v.name, price: v.price, maxGuests: v.guests, blocked };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-12 pt-6 md:px-10 md:pt-10">
      <h1 className="font-serif text-3xl leading-tight md:text-5xl">{v.name}</h1>

      <Gallery name={v.name} photos={photos} videos={v.videos} />

      <div className="mt-6 grid gap-12 md:mt-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
        <div>
          <Section first>
            <h2 className="text-xl font-semibold tracking-tight md:text-[22px]">Entire villa in {v.location}</h2>
            <p className="mt-1 text-[15px] text-ink/80">{[`${v.guests} guests`, `${v.bedrooms} bedroom${v.bedrooms === 1 ? "" : "s"}`, `${v.bathrooms} bathroom${v.bathrooms === 1 ? "" : "s"}`].join(" · ")}</p>
            <p className="mt-2 text-[15px] lg:hidden"><span className="font-semibold">{money(v.price)}</span> <span className="text-stone">night · taxes extra</span></p>
          </Section>

          <Section>
            <ul className="space-y-6">
              <Highlight icon={<LuMapPin />} title={`In ${v.location}`} text={/udaipur/i.test(city) ? "The City of Lakes: palaces, lakeside cafés and the Aravalli hills close by." : "Exact address shared once your booking is confirmed."} />
              {pool && <Highlight icon={<LuWaves />} title={pool} text="Yours alone for the stay: no shared pool, garden or walls with other guests." />}
              <Highlight icon={<LuBadgeCheck />} title="Personally inspected" text="Chosen and checked by our own team before it is listed." />
              <Highlight icon={<span className="font-serif text-sm">{initials}</span>} dark title={`Hosted by ${BRAND}`} text={`Local team in ${city} · replies within hours`} />
            </ul>
          </Section>

          {v.description && (
            <Section>
              <p className="whitespace-pre-line text-[15px] leading-7 text-ink/85 md:text-base md:leading-7">{v.description}</p>
            </Section>
          )}

          {v.amenities.length > 0 && (
            <Section>
              <h2 className={H2}>What this place offers</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">{v.amenities.slice(0, 10).map((a) => <Amenity key={a} a={a} />)}</ul>
              {v.amenities.length > 10 && (
                <details className="group mt-4">
                  <summary className="inline-block cursor-pointer list-none rounded-lg border border-ink px-5 py-2.5 text-sm font-medium hover:bg-ink/5 group-open:hidden">Show all {v.amenities.length} amenities</summary>
                  <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">{v.amenities.slice(10).map((a) => <Amenity key={a} a={a} />)}</ul>
                </details>
              )}
            </Section>
          )}

          <Section>
            <h2 className={H2}>Where you&apos;ll be</h2>
            <p className="mt-2 font-medium">{v.location}</p>
            {/udaipur/i.test(city) && <p className="mt-1 text-[15px] text-stone">Lakes, palaces and old-city lanes, ringed by the Aravalli hills.</p>}
            {/* Area map only (no exact pin); the address is shared after confirmation. Lazy so it costs nothing until scrolled to. */}
            <iframe title={`Map of ${v.location}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(v.location)}&z=11&output=embed`}
              className="mt-4 h-64 w-full rounded-xl border-0 bg-sand md:h-80" />
          </Section>

          <Section>
            <h2 className={H2}>Meet your host</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2 md:items-center">
              <div className="flex items-center gap-5 rounded-2xl bg-white p-6 shadow-[0_6px_24px_rgba(0,0,0,0.08)]">
                <span aria-hidden className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-2xl text-ivory">{initials}</span>
                <div><p className="font-serif text-2xl">{BRAND}</p><p className="text-sm text-stone">Host · {city}</p></div>
              </div>
              <div className="text-[15px]">
                <p className="font-medium">Host details</p>
                <p className="mt-1 text-ink/80">Our own reservations team, based in {city}.<br />Replies within a few hours.</p>
                {contact && <a href={contact} className="mt-4 inline-block rounded-lg bg-ink/5 px-5 py-2.5 text-sm font-medium transition hover:bg-ink/10">Message host</a>}
              </div>
            </div>
          </Section>

          <Section>
            <h2 className={H2}>Things to know</h2>
            <div className="mt-6 grid gap-8 text-[15px] sm:grid-cols-2 md:grid-cols-3">
              <Know icon={<LuMessageSquare />} title="Request to book" text="We confirm availability personally before anything is paid." />
              <Know icon={<LuDoorOpen />} title={checkRule ? checkRule.split("·")[0].trim() : "Check-in"} text={checkRule ? `${checkRule.split("·")[1]?.trim() ?? ""}, our host meets you on arrival` : "Times confirmed with your booking"} />
              <Know icon={<LuClipboardList />} title="House rules" text={rules[0] ?? "Shared with your confirmation"} more={rules.slice(1)} />
            </div>
          </Section>
        </div>

        {/* Desktop: sticky booking card, as on the big listing sites. Phones use the docked bar below. */}
        <aside className="hidden lg:block">
          <div className="sticky top-8 rounded-2xl border border-ink/10 bg-white p-6 shadow-[0_6px_16px_rgba(0,0,0,0.06)]">
            <p className="text-[15px]"><span className="text-2xl font-semibold">{money(v.price)}</span> <span className="text-stone">night</span></p>
            <div className="mt-5"><SearchBar compact card locations={[v.location]} values={q} villa={booking} /></div>
            <p className="mt-4 text-center text-sm text-stone">You won&apos;t be charged yet</p>
          </div>
        </aside>
      </div>

      <div className="lg:hidden"><SearchBar compact locations={[v.location]} values={q} villa={booking} /></div>
    </div>
  );
}

const H2 = "text-xl font-semibold tracking-tight md:text-[22px]";

function Section({ first, children }: { first?: boolean; children: React.ReactNode }) {
  return <section className={`py-7 md:py-10 ${first ? "pt-0 md:pt-0" : "border-t border-ink/10"}`}>{children}</section>;
}

function Highlight({ icon, title, text, dark }: { icon: React.ReactNode; title: string; text: string; dark?: boolean }) {
  return (
    <li className="flex gap-5">
      <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${dark ? "rounded-full bg-ink text-ivory" : "border border-ink/5 bg-white shadow-sm"}`}>{icon}</span>
      <div><p className="font-medium">{title}</p><p className="mt-0.5 text-[15px] text-stone">{text}</p></div>
    </li>
  );
}

function Amenity({ a }: { a: string }) {
  const Icon = amenityIcon(a);
  return <li className="flex items-center gap-4 text-[15px]"><Icon className="shrink-0 text-2xl text-ink/80" aria-hidden /> {a}</li>;
}

function Know({ icon, title, text, more = [] }: { icon: React.ReactNode; title: string; text: string; more?: string[] }) {
  return (
    <div>
      <span aria-hidden className="text-2xl text-gold">{icon}</span>
      <p className="mt-3 font-medium">{title}</p>
      <p className="mt-1 text-stone">{text}</p>
      {more.length > 0 && (
        <details className="group">
          <summary className="mt-1 cursor-pointer list-none font-medium underline underline-offset-2 group-open:hidden">Show more</summary>
          <ul className="mt-1 space-y-1 text-stone">{more.map((r) => <li key={r}>{r}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

// Picks an icon by keyword so amenities added from Telegram get a sensible one too.
const AMENITY_ICONS: [RegExp, IconType][] = [
  [/pool|slide|waterfall/i, LuWaves], [/chef|kitchen|cook/i, LuChefHat], [/dining|breakfast/i, LuUtensils],
  [/living|verandah|seating/i, LuSofa], [/parking|car/i, LuCar], [/air|ac\b|condition/i, LuSnowflake],
  [/lawn|garden|terrace/i, LuTrees], [/bonfire|fire/i, LuFlame], [/jacuzzi|bath/i, LuBath],
  [/wifi|internet/i, LuWifi], [/tv/i, LuTv], [/24\/7|service|housekeep/i, LuConciergeBell],
  [/power|backup/i, LuSparkles], [/essential/i, LuShieldCheck],
];
const amenityIcon = (a: string) => AMENITY_ICONS.find(([re]) => re.test(a))?.[1] ?? LuCheck;
