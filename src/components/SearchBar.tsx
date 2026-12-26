"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { DateRange } from "react-date-range";
import { addDays, eachDayOfInterval, format, parseISO, subDays } from "date-fns";
import { FiCalendar, FiHome, FiMapPin, FiMinus, FiPlus, FiSearch, FiUsers } from "react-icons/fi";
import { money, taxOn, TAX_PERCENT } from "@/lib/config";
import { nightsBetween, overlaps } from "@/lib/booking";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

// Still a plain GET form to /villas (hidden inputs carry the picks), so the URL filters keep working.
// With `villa` it books that villa instead: same bar, GET to its page so the booking form opens prefilled.
type VillaInfo = { id: string; name: string; price: number; maxGuests: number; blocked: { checkIn: string; checkOut: string }[] };
type Props = { locations: string[]; values?: { location?: string; checkIn?: string; checkOut?: string; guests?: string }; compact?: boolean; villa?: VillaInfo; floating?: boolean; card?: boolean };
type Panel = null | "dates" | "guests" | "details";

const MAX_GUESTS = 20;
const seg = "group relative flex min-w-0 cursor-pointer items-center gap-3 rounded-full px-5 py-3 text-left transition-colors duration-200 sm:px-6 sm:py-3.5";
const lbl = "block text-[10px] font-semibold uppercase tracking-[0.16em]";
const val = "mt-0.5 block truncate text-sm";
const EASE = "duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]";
// glass: dark frosted bar with white text, matching the navbar over the hero.
const THEMES = {
  glass: { shell: "border-white/15 bg-black/35", open: "border-white/15 bg-black/55", lbl: "text-white/80", val: "text-white", empty: "!text-white/75", icon: "text-[#e2c48f]", hover: "hover:bg-white/10", on: "bg-white/20 ring-1 ring-white/25", div: "bg-white/20", btn: "bg-white text-ink hover:bg-ivory",
    body: "rdr-dark text-white", sub: "text-white/65", rule: "border-white/15", clear: "text-white/70 hover:bg-white/10 hover:text-white", done: "bg-white text-ink hover:bg-ivory", step: "border-white/30 text-white hover:border-white hover:bg-white hover:text-ink disabled:hover:border-white/30 disabled:hover:bg-transparent disabled:hover:text-white", range: "#f8f5ef" },
};
// dark: the hero's glass look for pale pages; near-solid ink so it doesn't wash out grey on ivory.
const DARK = { ...THEMES.glass, shell: "border-white/10 bg-ink/90", open: "border-white/10 bg-ink/95" };
const FIELD_LIGHT = "w-full rounded-xl border border-ink/15 bg-white min-w-0 px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-stone focus:border-ink";
// light: the villa page's booking card on desktop, one white surface with ink text (like the big listing sites).
const LIGHT = { shell: "border-ink/10 bg-white", open: "border-ink/10 bg-white", lbl: "text-ink", val: "text-ink", empty: "!text-stone", icon: "text-gold", hover: "hover:bg-ink/[0.04]", on: "bg-ink/[0.04] !border-ink", div: "bg-ink/10", btn: "bg-ink text-ivory hover:bg-ink/90",
  body: "text-ink", sub: "text-stone", rule: "border-ink/10", clear: "text-stone hover:bg-ink/5 hover:text-ink", done: "bg-ink text-ivory hover:bg-ink/90", step: "border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-ivory disabled:hover:border-ink/25 disabled:hover:bg-transparent disabled:hover:text-ink", range: "#1c1b19" };
const ymd = (d: Date) => format(d, "yyyy-MM-dd");
// In place on phones: same layout, tighter padding and type.
const SNUG = "snug max-lg:[&>*]:gap-2.5 max-lg:[&>*]:px-3.5 max-lg:[&>*]:py-2 max-lg:[&_.block.text-sm]:text-[13px]";
// Docked on phones: a single slim row of icon + one line per field (labels hidden) via the .slim parent.
const SLIM = "slim max-lg:[&>*]:gap-0 max-lg:[&>*]:px-2.5 max-lg:[&>*]:py-1.5 max-lg:[&>*]:gap-2 max-lg:[&_svg.cal]:hidden max-lg:[&_.block.uppercase]:hidden max-lg:[&_.block.text-sm]:mt-0 max-lg:[&_.block.text-sm]:text-[13px]";
const FIELD = "w-full rounded-xl border border-white/15 bg-white/5 min-w-0 px-4 py-2.5 text-sm text-white outline-none transition placeholder:text-white/50 focus:border-[#e2c48f] focus:bg-white/10";

export default function SearchBar({ locations, values = {}, compact, villa, floating, card }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [rowH, setRowH] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [shown, setShown] = useState<Panel>(null); // keeps content in place while the bar folds shut
  const [focus, setFocus] = useState<[number, 0 | 1]>([0, 0]);
  const [start, setStart] = useState<Date | null>(values.checkIn ? parseISO(values.checkIn) : null);
  const [end, setEnd] = useState<Date | null>(values.checkOut ? parseISO(values.checkOut) : null);
  const [guests, setGuests] = useState(Number(values.guests) || (villa ? Math.min(2, villa.maxGuests) : 0));
  const [contact, setContact] = useState({ name: "", email: "", phone: "", notes: "" }); // kept in state so folding the bar never loses typing
  const [sending, setSending] = useState(false);
  const router = useRouter();
  const [twoMonths, setTwoMonths] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [rowNow, setRowNow] = useState(0); // current bar height (shrinks when docked on phones)
  const [contentH, setContentH] = useState(0); // natural height of the calendar / guests content
  const [vh, setVh] = useState(800);
  const [anchorTop, setAnchorTop] = useState(0); // where the bar sat on screen when it was opened
  const [docked, setDocked] = useState((!!villa && !card) || !!floating); // fixed to the bottom: always on villa pages and /villas, past the hero on home
  const [everDocked, setEverDocked] = useState(false);
  const dockedRef = useRef((!!villa && !card) || !!floating);

  // The wrapper keeps the closed in-place bar's height, so the bar expands (or docks) over the page instead of pushing it around.
  useLayoutEffect(() => {
    const row = rowRef.current, body = bodyRef.current;
    if (!row || !body) return;
    const ro = new ResizeObserver(() => {
      setRowNow(row.offsetHeight);
      if (!dockedRef.current) setRowH(row.offsetHeight);
      setContentH(body.offsetHeight);
    });
    ro.observe(row); ro.observe(body);
    const onResize = () => setVh(window.innerHeight);
    onResize(); window.addEventListener("resize", onResize);
    return () => { ro.disconnect(); window.removeEventListener("resize", onResize); };
  }, []);

  // Hero bar only: once its slot scrolls above the viewport, dock the bar to the bottom of the screen.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (compact || !wrap) return;
    const io = new IntersectionObserver(([e]) => {
      const d = !e.isIntersecting && e.boundingClientRect.bottom < 0;
      if (d === dockedRef.current) return;
      dockedRef.current = d; setDocked(d); setPanel(null);
      if (d) setEverDocked(true);
    });
    io.observe(wrap);
    return () => io.disconnect();
  }, [compact]);

  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const on = () => setTwoMonths(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => { if (panel) setShown(panel); }, [panel]);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (panel && !wasOpen.current && wrapRef.current) setAnchorTop(wrapRef.current.getBoundingClientRect().top);
    wasOpen.current = panel !== null;
  }, [panel]);

  useEffect(() => {
    if (!panel) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setPanel(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPanel(null); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [panel]);

  // Clicking the field that is already open folds the bar back up.
  const openDates = (which: 0 | 1) => {
    if (panel === "dates" && focus[1] === which) return setPanel(null);
    setFocus([0, which]); setPanel("dates");
  };
  const t = card ? LIGHT : compact || docked ? DARK : THEMES.glass;
  const field = card ? FIELD_LIGHT : FIELD;
  // Slim phone bar hides labels, so empty values name the field instead.
  const ph = (short: string, long: string) => (docked ? <><span className="lg:hidden">{short}</span><span className="max-lg:hidden">{long}</span></> : long); // docked bars sit on the page, not the video: use the solid look
  const nights = start && end ? nightsBetween(ymd(start), ymd(end)) : 0;
  // Reserve: pick dates first if needed, then the bar unfolds the guest-details form.
  const reserve = () => {
    if (!nights) { setFocus([0, start ? 1 : 0]); return setPanel("dates"); }
    setPanel(panel === "details" ? null : "details");
  };
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    if (!villa) return; // search mode: plain GET to /villas
    e.preventDefault();
    if (panel !== "details") return reserve();
    const stay = { checkIn: ymd(start!), checkOut: ymd(end!) };
    if (villa.blocked.some((b) => overlaps(b, stay))) { toast.error("Some of those nights are already booked"); return setPanel("dates"); }
    setSending(true);
    const res = await fetch("/api/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ villaId: villa.id, ...stay, guests, ...contact }) });
    const json = await res.json().catch(() => ({ error: "Something went wrong" }));
    setSending(false);
    if (!res.ok) return toast.error(json.error);
    router.push(`/booking/${json.id}`);
  }
  const maxGuests = villa?.maxGuests ?? MAX_GUESTS;
  // Nights already taken: checkIn .. checkOut-1 (the API rejects overlaps too).
  // Stable between renders: the calendar jumps back to the selected month whenever it gets a new ranges array.
  const ranges = useMemo(() => [{ key: "selection", startDate: start ?? new Date(), endDate: end ?? start ?? new Date() }], [start, end]);
  const disabledDates = villa?.blocked.flatMap((b) => eachDayOfInterval({ start: parseISO(b.checkIn), end: subDays(parseISO(b.checkOut), 1) }));
  const active = (on: boolean) => (on ? t.on : t.hover);
  const L = `${lbl} ${t.lbl}`, V = `${val} ${t.val}`;
  const open = panel !== null;
  const radius = card ? "rounded-2xl" : open ? "rounded-[28px]" : "rounded-[28px] lg:rounded-[40px]";
  // Fit on screen: cap the expanded height to the space between navbar and screen edge,
  // and in the hero slide the bar up just enough (never under the navbar) for it all to show.
  const NAV = 80, GAP = 16;
  const maxH = Math.max(160, vh - NAV - GAP - rowNow - (docked ? GAP : 0));
  const h = open ? Math.min(contentH, maxH) : 0;
  const shift = !docked && open && !compact ? Math.min(Math.max(0, anchorTop + rowNow + h - (vh - GAP)), Math.max(0, anchorTop - NAV)) : 0;
  const place = docked
    ? "fixed inset-x-3 bottom-3 z-50 mx-auto max-w-5xl sm:inset-x-6 sm:bottom-6 animate-[dockin_500ms_cubic-bezier(0.16,1,0.3,1)]"
    : `${rowH ? "absolute inset-x-0 top-0" : "relative"} ${everDocked ? "animate-[fadein_400ms_ease-out]" : ""}`;

  return (
    <div ref={wrapRef} className="relative z-30" style={rowH && !card ? { height: rowH } : undefined}>
      <form
        ref={ref}
        action="/villas"
        onSubmit={submit}
        style={shift ? { transform: `translateY(-${shift}px)` } : undefined}
        className={`${place} isolate flex flex-col transition-[border-radius,box-shadow,transform] ${EASE} ${radius} ${card ? "shadow-[0_6px_16px_rgba(0,0,0,0.06)]" : open ? "shadow-[0_40px_90px_-25px_rgba(0,0,0,0.65)]" : "shadow-[0_25px_60px_-25px_rgba(0,0,0,0.45)]"}`}
      >
        {/* One frosted surface behind the bar and its expanded area, so they read as a single piece. */}
        <span aria-hidden className={`absolute inset-0 -z-10 rounded-[inherit] border transition-colors ${docked ? "lg:backdrop-blur-xl" : "backdrop-blur-xl"} ${EASE} ${open || docked ? t.open : t.shell}`} />
        {start && end && <><input type="hidden" name="checkIn" value={ymd(start)} /><input type="hidden" name="checkOut" value={ymd(end)} /></>}
        {guests > 0 && <input type="hidden" name="guests" value={guests} />}

        {card && villa && <p className="px-6 pt-6 pb-4 text-[15px]"><span className="text-2xl font-semibold">{money(villa.price)}</span> <span className="text-stone">night</span></p>}
        <div ref={rowRef} className={`grid gap-1 ${card ? "grid-cols-2 gap-2 px-6 pb-2 [&>button]:!rounded-xl [&>button]:border [&>button]:border-ink/15 [&>button:nth-of-type(3)]:col-span-2 [&>div:last-child]:col-span-2 [&>div:last-child]:p-0 [&>div:last-child]:pt-2" : "lg:flex lg:items-stretch lg:gap-0 lg:p-1.5"} ${card ? "" : docked ? `grid-cols-[1fr_1fr_auto_auto] p-1 ${SLIM}` : `grid-cols-2 p-1 ${SNUG}`}`}>
          {/* Destination: plain text when there is only one, otherwise a styled select. */}
          <div className={`${seg} col-span-2 !cursor-default lg:flex-[1.4] ${docked ? "max-lg:hidden" : ""} ${card ? "!hidden" : ""}`}>
            {villa ? <FiHome className={`shrink-0 ${t.icon}`} aria-hidden /> : <FiMapPin className={`shrink-0 ${t.icon}`} aria-hidden />}
            <div className="min-w-0 flex-1">
              <span className={L}>{villa ? `${money(villa.price)} / night` : "Destination"}</span>
              {villa ? (
                <span className={V}>{villa.name}</span>
              ) : locations.length === 1 ? (
                <span className={V}>{locations[0]}</span>
              ) : (
                <select name="location" defaultValue={values.location ?? ""} className={`${V} w-full cursor-pointer appearance-none bg-transparent outline-none`}>
                  <option value="">Anywhere</option>
                  {locations.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              )}
            </div>
          </div>

          {!card && <Divider className={t.div} />}
          <button type="button" onClick={() => openDates(0)} aria-label={`Check-in${start ? `: ${format(start, "d MMM")}` : ""}`} aria-expanded={panel === "dates"} className={`${seg} lg:flex-1 ${active(panel === "dates" && focus[1] === 0)}`}>
            <FiCalendar className={`cal shrink-0 ${t.icon}`} aria-hidden />
            <span className="min-w-0"><span className={L}>Check-in</span><span className={`${V} ${start ? "" : t.empty}`}>{start ? format(start, docked ? "d MMM" : "EEE, d MMM") : ph("From", "Add date")}</span></span>
          </button>
          {!card && <Divider className={t.div} />}
          <button type="button" onClick={() => openDates(1)} aria-label={`Check-out${end ? `: ${format(end, "d MMM")}` : ""}`} aria-expanded={panel === "dates"} className={`${seg} lg:flex-1 ${active(panel === "dates" && focus[1] === 1)}`}>
            <FiCalendar className={`cal shrink-0 ${t.icon}`} aria-hidden />
            <span className="min-w-0"><span className={L}>Check-out</span><span className={`${V} ${end ? "" : t.empty}`}>{end ? format(end, docked ? "d MMM" : "EEE, d MMM") : ph("To", "Add date")}</span></span>
          </button>
          {!card && <Divider className={t.div} />}
          <button type="button" onClick={() => setPanel(panel === "guests" ? null : "guests")} aria-label={`Guests${guests ? `: ${guests}` : ""}`} aria-expanded={panel === "guests"} className={`${seg} lg:flex-[0.9] ${active(panel === "guests")}`}>
            <FiUsers className={`shrink-0 ${t.icon}`} aria-hidden />
            <span className="min-w-0"><span className={L}>Guests</span><span className={`${V} ${guests ? "" : t.empty}`}>{guests ? ph(String(guests), `${guests} guest${guests > 1 ? "s" : ""}`) : ph("", "Add guests")}</span></span>
          </button>

          <div className="flex items-center p-0.5 lg:pl-2">
            <button type={villa ? "button" : "submit"} onClick={villa ? reserve : undefined} className={`flex h-full min-h-12 w-full cursor-pointer items-center justify-center gap-2 ${card ? "rounded-xl" : "rounded-full"} px-7 text-sm font-medium max-lg:[.slim_&]:min-h-10 max-lg:[.slim_&]:px-3.5 max-lg:[.snug_&]:min-h-10 tracking-wide shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.97] ${t.btn}`}>
              {villa ? <><FiCalendar aria-hidden /> <span className="max-lg:[.slim_&]:sr-only">Reserve</span></> : <><FiSearch aria-hidden /> <span className="max-lg:[.slim_&]:sr-only">Search</span></>}
            </button>
          </div>
        </div>

        {/* Expanding area: its height animates to the measured content height, so opening, closing and
            switching between calendar and guests all glide. Docked at the bottom, it sits above the bar and grows upward. */}
        <div aria-hidden={!open} style={{ height: h }} className={`overflow-hidden transition-[height] ${EASE} ${docked ? "order-first" : ""}`}>
          <div style={{ maxHeight: maxH }} className="overflow-y-auto overscroll-contain">
            <div ref={bodyRef} className={`${t.body} ${docked ? "border-b" : "border-t"} ${t.rule} mx-4 py-4 transition-[opacity,transform] ${EASE} sm:mx-6 sm:py-6 ${open ? "translate-y-0 opacity-100" : `pointer-events-none opacity-0 ${docked ? "translate-y-2" : "-translate-y-2"}`}`}>
              <div key={shown ?? "none"} className="animate-[fadein_350ms_ease-out]">
              {shown === "dates" && (
                <>
                  <div className="mx-auto max-w-3xl">
                    <DateRange
                      ranges={ranges}
                      focusedRange={focus}
                      onRangeFocusChange={(f) => setFocus(f as [number, 0 | 1])}
                      onChange={(r) => {
                        const s = r.selection.startDate!, e = r.selection.endDate!;
                        setStart(s); setEnd(e > s ? e : null);
                        if (e > s && focus[1] === 1) setPanel("guests"); // range done: move on to guests
                      }}
                      minDate={new Date()} maxDate={addDays(new Date(), 540)} disabledDates={disabledDates}
                      months={twoMonths && !card ? 2 : 1} direction="horizontal" showDateDisplay={false} showMonthAndYearPickers={false}
                      rangeColors={[t.range]} weekdayDisplayFormat="EEEEEE"
                    />
                  </div>
                  <div className={`mx-auto mt-3 flex max-w-3xl items-center justify-between border-t pt-3 text-sm ${t.rule}`}>
                    <button type="button" onClick={() => { setStart(null); setEnd(null); setFocus([0, 0]); }} className={`cursor-pointer rounded-full px-3 py-1.5 underline-offset-4 transition hover:underline ${t.clear}`}>Clear dates</button>
                    <button type="button" onClick={() => setPanel(null)} className={`cursor-pointer rounded-full px-5 py-2 transition ${t.done}`}>Done</button>
                  </div>
                </>
              )}
              {shown === "guests" && (
                <div className="ml-auto flex max-w-md flex-wrap items-center justify-between gap-4">
                  <div><p className="font-medium">Guests</p><p className={`text-xs ${t.sub}`}>Adults and children</p></div>
                  <div className="flex items-center gap-4">
                    <Step className={t.step} label="Fewer guests" disabled={guests <= 0} onClick={() => setGuests(guests - 1)}><FiMinus /></Step>
                    <span className="w-6 text-center tabular-nums">{guests}</span>
                    <Step className={t.step} label="More guests" disabled={guests >= maxGuests} onClick={() => setGuests(guests + 1)}><FiPlus /></Step>
                    <button type="button" onClick={() => setPanel(villa && nights ? "details" : null)} className={`ml-2 cursor-pointer rounded-full px-5 py-2 text-sm transition ${t.done}`}>{villa && nights ? "Next" : "Done"}</button>
                  </div>
                </div>
              )}
              {shown === "details" && villa && start && end && (
                <div className="mx-auto max-w-3xl">
                  <div className={`grid gap-2.5 sm:gap-3 ${card ? "grid-cols-1 [&>*]:!col-span-1" : "grid-cols-2"}`}>
                    <input required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="Full name" autoComplete="name" className={`${field} max-sm:col-span-2`} />
                    <input required type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="Email" autoComplete="email" className={field} />
                    <input required type="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="Phone / WhatsApp" autoComplete="tel" className={field} />
                    <input value={contact.notes} onChange={(e) => setContact({ ...contact, notes: e.target.value })} placeholder="Special requests (optional)" className={`${field} max-sm:col-span-2`} />
                  </div>
                  <div className={`mt-4 space-y-1.5 border-t pt-4 text-sm ${t.rule}`}>
                    <div className="flex justify-between"><span className={t.sub}>{money(villa.price)} × {nights} night{nights > 1 ? "s" : ""} · {guests} guest{guests > 1 ? "s" : ""}</span><span>{money(villa.price * nights)}</span></div>
                    {TAX_PERCENT > 0 && <div className="flex justify-between"><span className={t.sub}>Taxes (GST {TAX_PERCENT}%)</span><span>{money(taxOn(villa.price * nights))}</span></div>}
                    <div className="flex justify-between pt-1 font-semibold"><span>Total</span><span>{money(villa.price * nights + taxOn(villa.price * nights))}</span></div>
                  </div>
                  <div className={`mt-4 flex items-center justify-between gap-3 ${card ? "flex-col items-stretch" : "max-sm:flex-col max-sm:items-stretch"}`}>
                    <p className={`text-xs max-sm:hidden ${card ? "order-last text-center" : ""} ${t.sub}`}>You won&apos;t be charged now. We confirm availability and contact you personally.</p>
                    <button disabled={sending} className={`cursor-pointer rounded-full px-6 py-2.5 text-sm font-medium transition disabled:opacity-60 ${t.done}`}>{sending ? "Sending request…" : "Request to book"}</button>
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
        </div>
        {card && panel !== "details" && <p className="px-6 pt-2 pb-5 text-center text-sm text-stone">You won&apos;t be charged yet</p>}
      </form>
    </div>
  );
}

function Divider({ className }: { className: string }) {
  return <span aria-hidden className={`hidden w-px self-center lg:block lg:h-8 ${className}`} />;
}

function Step({ className, label, disabled, onClick, children }: { className: string; label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick}
      className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition active:scale-90 disabled:cursor-not-allowed disabled:opacity-30 ${className}`}>
      {children}
    </button>
  );
}
