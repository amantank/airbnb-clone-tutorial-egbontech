"use client";
import { useEffect, useRef, useState } from "react";
import { DateRange } from "react-date-range";
import { addDays, format, parseISO } from "date-fns";
import { FiCalendar, FiMapPin, FiMinus, FiPlus, FiSearch, FiUsers } from "react-icons/fi";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

// Still a plain GET form to /villas (hidden inputs carry the picks), so the URL filters keep working.
type Props = { locations: string[]; values?: { location?: string; checkIn?: string; checkOut?: string; guests?: string }; compact?: boolean };
type Panel = null | "dates" | "guests";

const MAX_GUESTS = 20;
const seg = "group relative flex min-w-0 cursor-pointer items-center gap-3 rounded-full px-5 py-3 text-left transition-colors duration-200 sm:px-6 sm:py-3.5";
const lbl = "block text-[10px] font-semibold uppercase tracking-[0.16em] text-stone";
const val = "mt-0.5 block truncate text-sm text-ink";
const ymd = (d: Date) => format(d, "yyyy-MM-dd");

export default function SearchBar({ locations, values = {}, compact }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [focus, setFocus] = useState<[number, 0 | 1]>([0, 0]);
  const [start, setStart] = useState<Date | null>(values.checkIn ? parseISO(values.checkIn) : null);
  const [end, setEnd] = useState<Date | null>(values.checkOut ? parseISO(values.checkOut) : null);
  const [guests, setGuests] = useState(Number(values.guests) || 0);
  const [twoMonths, setTwoMonths] = useState(false);

  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const on = () => setTwoMonths(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (!panel) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setPanel(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPanel(null); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [panel]);

  const openDates = (which: 0 | 1) => { setFocus([0, which]); setPanel("dates"); };
  const active = (on: boolean) => (on ? "bg-white shadow-[0_6px_24px_-8px_rgba(0,0,0,0.25)]" : "hover:bg-ink/[0.05]");
  // Frosted glass so the hero video shows through softly; a touch more opaque while a panel is open.
  const shell = panel ? "bg-sand/85" : "bg-white/75";

  return (
    <form
      ref={ref}
      action="/villas"
      className={`relative grid grid-cols-2 gap-1 border border-white/40 p-1.5 backdrop-blur-xl backdrop-saturate-150 shadow-[0_25px_60px_-25px_rgba(0,0,0,0.45)] transition-colors duration-300 lg:flex lg:items-stretch lg:gap-0 ${shell} ${compact ? "rounded-2xl" : "rounded-3xl lg:rounded-full"}`}
    >
      {start && end && <><input type="hidden" name="checkIn" value={ymd(start)} /><input type="hidden" name="checkOut" value={ymd(end)} /></>}
      {guests > 0 && <input type="hidden" name="guests" value={guests} />}

      {/* Destination: plain text when there is only one, otherwise a styled select. */}
      <div className={`${seg} col-span-2 !cursor-default lg:flex-[1.4]`}>
        <FiMapPin className="shrink-0 text-gold" aria-hidden />
        <div className="min-w-0 flex-1">
          <span className={lbl}>Destination</span>
          {locations.length === 1 ? (
            <span className={val}>{locations[0]}</span>
          ) : (
            <select name="location" defaultValue={values.location ?? ""} className={`${val} w-full cursor-pointer appearance-none bg-transparent outline-none`}>
              <option value="">Anywhere</option>
              {locations.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          )}
        </div>
      </div>

      <Divider />
      <button type="button" onClick={() => openDates(0)} aria-expanded={panel === "dates"} className={`${seg} lg:flex-1 ${active(panel === "dates" && focus[1] === 0)}`}>
        <FiCalendar className="shrink-0 text-gold" aria-hidden />
        <span className="min-w-0"><span className={lbl}>Check-in</span><span className={`${val} ${start ? "" : "text-stone/70"}`}>{start ? format(start, "EEE, d MMM") : "Add date"}</span></span>
      </button>
      <Divider />
      <button type="button" onClick={() => openDates(1)} aria-expanded={panel === "dates"} className={`${seg} lg:flex-1 ${active(panel === "dates" && focus[1] === 1)}`}>
        <FiCalendar className="shrink-0 text-gold" aria-hidden />
        <span className="min-w-0"><span className={lbl}>Check-out</span><span className={`${val} ${end ? "" : "text-stone/70"}`}>{end ? format(end, "EEE, d MMM") : "Add date"}</span></span>
      </button>
      <Divider />
      <button type="button" onClick={() => setPanel(panel === "guests" ? null : "guests")} aria-expanded={panel === "guests"} className={`${seg} lg:flex-[0.9] ${active(panel === "guests")}`}>
        <FiUsers className="shrink-0 text-gold" aria-hidden />
        <span className="min-w-0"><span className={lbl}>Guests</span><span className={`${val} ${guests ? "" : "text-stone/70"}`}>{guests ? `${guests} guest${guests > 1 ? "s" : ""}` : "Add guests"}</span></span>
      </button>

      <div className="flex items-center p-0.5 lg:pl-2">
        <button className="flex h-full min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-forest px-7 text-sm font-medium tracking-wide text-ivory shadow-sm transition-all duration-200 hover:bg-ink hover:shadow-md active:scale-[0.97]">
          <FiSearch aria-hidden /> Search
        </button>
      </div>

      {panel === "dates" && (
        <div className="absolute left-0 right-0 top-full z-40 mt-3 animate-[pop_180ms_ease-out] rounded-3xl bg-white p-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.4)] sm:p-6 lg:left-[18%] lg:right-auto">
          <DateRange
            ranges={[{ key: "selection", startDate: start ?? new Date(), endDate: end ?? start ?? new Date() }]}
            focusedRange={focus}
            onRangeFocusChange={(f) => setFocus(f as [number, 0 | 1])}
            onChange={(r) => {
              const s = r.selection.startDate!, e = r.selection.endDate!;
              setStart(s); setEnd(e > s ? e : null);
              if (e > s && focus[1] === 1) setPanel("guests"); // range done: move on to guests
            }}
            minDate={new Date()} maxDate={addDays(new Date(), 540)}
            months={twoMonths ? 2 : 1} direction="horizontal" showDateDisplay={false} showMonthAndYearPickers={false}
            rangeColors={["#1f3a32"]} weekdayDisplayFormat="EEEEEE"
          />
          <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-3 text-sm">
            <button type="button" onClick={() => { setStart(null); setEnd(null); setFocus([0, 0]); }} className="cursor-pointer rounded-full px-3 py-1.5 text-stone underline-offset-4 transition hover:bg-ink/5 hover:text-ink hover:underline">Clear dates</button>
            <button type="button" onClick={() => setPanel(null)} className="cursor-pointer rounded-full bg-ink px-5 py-2 text-ivory transition hover:bg-forest">Done</button>
          </div>
        </div>
      )}

      {panel === "guests" && (
        <div className="absolute right-0 top-full z-40 mt-3 w-full animate-[pop_180ms_ease-out] rounded-3xl bg-white p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.4)] sm:w-80">
          <div className="flex items-center justify-between">
            <div><p className="font-medium text-ink">Guests</p><p className="text-xs text-stone">Adults and children</p></div>
            <div className="flex items-center gap-4">
              <Step label="Fewer guests" disabled={guests <= 0} onClick={() => setGuests(guests - 1)}><FiMinus /></Step>
              <span className="w-6 text-center tabular-nums text-ink">{guests}</span>
              <Step label="More guests" disabled={guests >= MAX_GUESTS} onClick={() => setGuests(guests + 1)}><FiPlus /></Step>
            </div>
          </div>
          <button type="button" onClick={() => setPanel(null)} className="mt-6 w-full cursor-pointer rounded-full bg-ink py-2.5 text-sm text-ivory transition hover:bg-forest">Done</button>
        </div>
      )}
    </form>
  );
}

function Divider() {
  return <span aria-hidden className="hidden w-px self-center bg-ink/10 lg:block lg:h-8" />;
}

function Step({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-ink/20 text-ink transition hover:border-ink hover:bg-ink hover:text-ivory active:scale-90 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-ink/20 disabled:hover:bg-transparent disabled:hover:text-ink">
      {children}
    </button>
  );
}
