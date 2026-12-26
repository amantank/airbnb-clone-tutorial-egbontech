"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DateRange } from "react-date-range";
import { addDays, eachDayOfInterval, format, parseISO, subDays } from "date-fns";
import { FiCalendar, FiHome, FiMapPin, FiMinus, FiPlus, FiSearch, FiUsers } from "react-icons/fi";
import { money } from "@/lib/config";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

// Still a plain GET form to /villas (hidden inputs carry the picks), so the URL filters keep working.
// With `villa` it books that villa instead: same bar, GET to its page so the booking form opens prefilled.
type VillaInfo = { id: string; name: string; price: number; maxGuests: number; blocked: { checkIn: string; checkOut: string }[] };
type Props = { locations: string[]; values?: { location?: string; checkIn?: string; checkOut?: string; guests?: string }; compact?: boolean; villa?: VillaInfo };
type Panel = null | "dates" | "guests";

const MAX_GUESTS = 20;
const seg = "group relative flex min-w-0 cursor-pointer items-center gap-3 rounded-full px-5 py-3 text-left transition-colors duration-200 sm:px-6 sm:py-3.5";
const lbl = "block text-[10px] font-semibold uppercase tracking-[0.16em]";
const val = "mt-0.5 block truncate text-sm";
const EASE = "duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]";
// glass: dark frosted bar with white text, matching the navbar over the hero. light: for pale pages like /villas.
const THEMES = {
  glass: { shell: "border-white/15 bg-black/35", open: "border-white/15 bg-black/55", lbl: "text-white/80", val: "text-white", empty: "!text-white/75", icon: "text-[#e2c48f]", hover: "hover:bg-white/10", on: "bg-white/20 ring-1 ring-white/25", div: "bg-white/20", btn: "bg-white text-ink hover:bg-ivory",
    body: "rdr-dark text-white", sub: "text-white/65", rule: "border-white/15", clear: "text-white/70 hover:bg-white/10 hover:text-white", done: "bg-white text-ink hover:bg-ivory", step: "border-white/30 text-white hover:border-white hover:bg-white hover:text-ink disabled:hover:border-white/30 disabled:hover:bg-transparent disabled:hover:text-white", range: "#f8f5ef" },
  light: { shell: "border-ink/5 bg-white", open: "border-ink/5 bg-white", lbl: "text-stone", val: "text-ink", empty: "!text-stone/70", icon: "text-gold", hover: "hover:bg-ink/[0.05]", on: "bg-sand", div: "bg-ink/10", btn: "bg-forest text-ivory hover:bg-ink",
    body: "text-ink", sub: "text-stone", rule: "border-ink/10", clear: "text-stone hover:bg-ink/5 hover:text-ink", done: "bg-ink text-ivory hover:bg-forest", step: "border-ink/20 text-ink hover:border-ink hover:bg-ink hover:text-ivory disabled:hover:border-ink/20 disabled:hover:bg-transparent disabled:hover:text-ink", range: "#1f3a32" },
};
const ymd = (d: Date) => format(d, "yyyy-MM-dd");

export default function SearchBar({ locations, values = {}, compact, villa }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [rowH, setRowH] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [shown, setShown] = useState<Panel>(null); // keeps content in place while the bar folds shut
  const [focus, setFocus] = useState<[number, 0 | 1]>([0, 0]);
  const [start, setStart] = useState<Date | null>(values.checkIn ? parseISO(values.checkIn) : null);
  const [end, setEnd] = useState<Date | null>(values.checkOut ? parseISO(values.checkOut) : null);
  const [guests, setGuests] = useState(Number(values.guests) || 0);
  const [twoMonths, setTwoMonths] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [rowNow, setRowNow] = useState(0); // current bar height (shrinks when docked on phones)
  const [contentH, setContentH] = useState(0); // natural height of the calendar / guests content
  const [vh, setVh] = useState(800);
  const [anchorTop, setAnchorTop] = useState(0); // where the bar sat on screen when it was opened
  const [docked, setDocked] = useState(false); // scrolled past the hero: bar is fixed to the bottom
  const [everDocked, setEverDocked] = useState(false);
  const dockedRef = useRef(false);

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
    if ((compact && !villa) || !wrap) return;
    const io = new IntersectionObserver(([e]) => {
      const d = !e.isIntersecting && e.boundingClientRect.bottom < 0;
      if (d === dockedRef.current) return;
      dockedRef.current = d; setDocked(d); setPanel(null);
      if (d) setEverDocked(true);
    });
    io.observe(wrap);
    return () => io.disconnect();
  }, [compact, villa]);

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
  const t = THEMES[compact && !docked ? "light" : "glass"];
  const maxGuests = villa?.maxGuests ?? MAX_GUESTS;
  // Nights already taken: checkIn .. checkOut-1 (same rule as BookingForm).
  const disabledDates = villa?.blocked.flatMap((b) => eachDayOfInterval({ start: parseISO(b.checkIn), end: subDays(parseISO(b.checkOut), 1) }));
  const active = (on: boolean) => (on ? t.on : t.hover);
  const L = `${lbl} ${t.lbl}`, V = `${val} ${t.val}`;
  const open = panel !== null;
  const radius = compact && !docked ? "rounded-2xl" : open ? "rounded-[28px]" : "rounded-[28px] lg:rounded-[40px]";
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
    <div ref={wrapRef} className="relative z-30" style={rowH ? { height: rowH } : undefined}>
      <form
        ref={ref}
        action={villa ? `/villas/${villa.id}#book` : "/villas"}
        style={shift ? { transform: `translateY(-${shift}px)` } : undefined}
        className={`${place} isolate flex flex-col transition-[border-radius,box-shadow,transform] ${EASE} ${radius} ${open ? "shadow-[0_40px_90px_-25px_rgba(0,0,0,0.65)]" : "shadow-[0_25px_60px_-25px_rgba(0,0,0,0.45)]"}`}
      >
        {/* One frosted surface behind the bar and its expanded area, so they read as a single piece. */}
        <span aria-hidden className={`absolute inset-0 -z-10 rounded-[inherit] border backdrop-blur-xl transition-colors ${EASE} ${open || docked ? t.open : t.shell}`} />
        {start && end && <><input type="hidden" name="checkIn" value={ymd(start)} /><input type="hidden" name="checkOut" value={ymd(end)} /></>}
        {guests > 0 && <input type="hidden" name="guests" value={guests} />}

        <div ref={rowRef} className="grid grid-cols-2 gap-1 p-1.5 lg:flex lg:items-stretch lg:gap-0">
          {/* Destination: plain text when there is only one, otherwise a styled select. */}
          <div className={`${seg} col-span-2 !cursor-default lg:flex-[1.4] ${docked ? "max-lg:hidden" : ""}`}>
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

          <Divider className={t.div} />
          <button type="button" onClick={() => openDates(0)} aria-expanded={panel === "dates"} className={`${seg} lg:flex-1 ${active(panel === "dates" && focus[1] === 0)}`}>
            <FiCalendar className={`shrink-0 ${t.icon}`} aria-hidden />
            <span className="min-w-0"><span className={L}>Check-in</span><span className={`${V} ${start ? "" : t.empty}`}>{start ? format(start, "EEE, d MMM") : "Add date"}</span></span>
          </button>
          <Divider className={t.div} />
          <button type="button" onClick={() => openDates(1)} aria-expanded={panel === "dates"} className={`${seg} lg:flex-1 ${active(panel === "dates" && focus[1] === 1)}`}>
            <FiCalendar className={`shrink-0 ${t.icon}`} aria-hidden />
            <span className="min-w-0"><span className={L}>Check-out</span><span className={`${V} ${end ? "" : t.empty}`}>{end ? format(end, "EEE, d MMM") : "Add date"}</span></span>
          </button>
          <Divider className={t.div} />
          <button type="button" onClick={() => setPanel(panel === "guests" ? null : "guests")} aria-expanded={panel === "guests"} className={`${seg} lg:flex-[0.9] ${active(panel === "guests")}`}>
            <FiUsers className={`shrink-0 ${t.icon}`} aria-hidden />
            <span className="min-w-0"><span className={L}>Guests</span><span className={`${V} ${guests ? "" : t.empty}`}>{guests ? `${guests} guest${guests > 1 ? "s" : ""}` : "Add guests"}</span></span>
          </button>

          <div className="flex items-center p-0.5 lg:pl-2">
            <button className={`flex h-full min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-7 text-sm font-medium tracking-wide shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.97] ${t.btn}`}>
              {villa ? <><FiCalendar aria-hidden /> Reserve</> : <><FiSearch aria-hidden /> Search</>}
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
                      ranges={[{ key: "selection", startDate: start ?? new Date(), endDate: end ?? start ?? new Date() }]}
                      focusedRange={focus}
                      onRangeFocusChange={(f) => setFocus(f as [number, 0 | 1])}
                      onChange={(r) => {
                        const s = r.selection.startDate!, e = r.selection.endDate!;
                        setStart(s); setEnd(e > s ? e : null);
                        if (e > s && focus[1] === 1) setPanel("guests"); // range done: move on to guests
                      }}
                      minDate={new Date()} maxDate={addDays(new Date(), 540)} disabledDates={disabledDates}
                      months={twoMonths ? 2 : 1} direction="horizontal" showDateDisplay={false} showMonthAndYearPickers={false}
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
                    <button type="button" onClick={() => setPanel(null)} className={`ml-2 cursor-pointer rounded-full px-5 py-2 text-sm transition ${t.done}`}>Done</button>
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
        </div>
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
