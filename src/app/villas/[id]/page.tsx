import { notFound } from "next/navigation";
import { blockedRanges, getVilla } from "@/lib/db";
import type { Metadata } from "next";
import { BRAND } from "@/lib/config";
import { PLACEHOLDER } from "@/components/VillaCard";
import Gallery from "@/components/Gallery";
import SearchBar from "@/components/SearchBar";
import { LuBath, LuBedDouble, LuCheck, LuInfo, LuMapPin, LuUsers } from "react-icons/lu";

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

  return (
    <div className="mx-auto max-w-7xl px-5 pb-32 pt-10 md:px-10">
      <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-stone"><LuMapPin /> {v.location}</p>
      <h1 className="mt-2 font-serif text-5xl md:text-6xl">{v.name}</h1>

      <Gallery name={v.name} photos={photos} videos={v.videos} />

      <div className="mt-14 max-w-3xl">
        <div>
          <div className="flex flex-wrap gap-8 border-y border-ink/10 py-6 text-sm">
            <span className="flex items-center gap-2"><LuUsers className="text-gold" /> Up to {v.guests} guests</span>
            <span className="flex items-center gap-2"><LuBedDouble className="text-gold" /> {v.bedrooms} bedrooms</span>
            <span className="flex items-center gap-2"><LuBath className="text-gold" /> {v.bathrooms} bathrooms</span>
          </div>
          <h2 className="mt-10 font-serif text-3xl">About the villa</h2>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-stone">{v.description}</p>
          {v.amenities.length > 0 && (
            <>
              <h2 className="mt-12 font-serif text-3xl">Amenities</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {v.amenities.map((a) => <li key={a} className="flex items-center gap-3 text-stone"><LuCheck className="text-gold" /> {a}</li>)}
              </ul>
            </>
          )}
          {v.rules && v.rules.length > 0 && (
            <>
              <h2 className="mt-12 font-serif text-3xl">House rules</h2>
              <ul className="mt-5 space-y-3">
                {v.rules.map((r) => <li key={r} className="flex items-start gap-3 text-stone"><LuInfo className="mt-1 flex-none text-gold" /> {r}</li>)}
              </ul>
            </>
          )}
          <h2 className="mt-12 font-serif text-3xl">Location</h2>
          <p className="mt-4 text-stone">{v.location}. The exact address is shared once your booking is confirmed.</p>
        </div>
      </div>

      {/* Same expanding bar as the home page, booking this villa, always docked to the bottom; Reserve unfolds the booking form. */}
      <SearchBar compact locations={[v.location]} values={q} villa={{ id: v._id, name: v.name, price: v.price, maxGuests: v.guests, blocked }} />
    </div>
  );
}
