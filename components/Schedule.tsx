"use client";

import { ReactNode, useEffect, useState } from "react";

const button = "h-11 shrink-0 touch-manipulation rounded-full px-5 text-sm font-semibold active:scale-95";
const primary = `${button} bg-[#c4766e] text-white`;
const secondary = `${button} border border-stone-300 dark:border-white/15`;

const format = (at: number) =>
  new Date(at).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// Downloads a calendar event with a reminder 10 minutes before
function addToCalendar(at: number, url: string) {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DuoScrolls//EN", "BEGIN:VEVENT",
    `UID:${at}@duoscrolls`, `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(at)}`, `DTEND:${stamp(at + 2 * 3600_000)}`,
    "SUMMARY:Watch night on DuoScrolls", `DESCRIPTION:${url}`, `URL:${url}`,
    "BEGIN:VALARM", "TRIGGER:-PT10M", "ACTION:DISPLAY", "DESCRIPTION:Watch night soon", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "watch-night.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function SchedulePlanner() {
  const [time, setTime] = useState("");
  const [plan, setPlan] = useState<{ at: number; url: string } | null>(null);
  const [note, setNote] = useState("");

  function create() {
    const at = new Date(time).getTime();
    if (!at || at <= Date.now()) {
      setPlan(null);
      setNote("Pick a time in the future.");
      return;
    }
    setPlan({ at, url: `${location.origin}${location.pathname}?at=${at}` });
    setNote("");
  }

  async function share() {
    if (!plan) return;
    const text = `Watch with me on DuoScrolls, ${format(plan.at)}`;
    try {
      if (navigator.share) await navigator.share({ text, url: plan.url });
      else {
        await navigator.clipboard.writeText(`${text}\n${plan.url}`);
        setNote("Invite copied");
      }
    } catch {
      // Share sheet closed
    }
  }

  return (
    <section className="mx-4 rounded-2xl border border-stone-200 bg-white p-4 sm:mx-0 dark:border-white/10 dark:bg-white/5">
      <h2 className="text-sm font-semibold">Plan a watch night</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          type="datetime-local"
          aria-label="Date and time"
          value={time}
          onChange={(e) => {
            setTime(e.target.value);
            setPlan(null);
          }}
          className="h-11 min-w-0 flex-1 rounded-full border border-stone-300 bg-transparent px-4 text-base dark:border-white/10"
        />
        <button onClick={create} className={primary}>Create link</button>
      </div>
      {plan && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="w-full text-sm">Set for {format(plan.at)}</p>
          <button onClick={share} className={primary}>Share invite</button>
          <button onClick={() => addToCalendar(plan.at, plan.url)} className={secondary}>Add to calendar</button>
        </div>
      )}
      {note && <p role="status" className="mt-2 text-sm text-stone-500">{note}</p>}
    </section>
  );
}

// Shows a countdown instead of the room until the time in the link (?at=)
export function ScheduleGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ at: number; now: number } | null>(null);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    const at = Number(new URLSearchParams(location.search).get("at")) || 0;
    const tick = () => setState({ at, now: Date.now() });
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  if (!state) return null;
  const left = Math.ceil((state.at - state.now) / 1000);
  if (skipped || !(left > 0) || Number.isNaN(new Date(state.at).getTime())) return <>{children}</>;

  const days = Math.floor(left / 86400);
  const clock = [Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-sm font-semibold">Watch night starts in</p>
      <p className="text-5xl font-bold tabular-nums">{days > 0 && `${days}d `}{clock}</p>
      <p className="text-stone-500">{format(state.at)}</p>
      <button onClick={() => addToCalendar(state.at, location.href)} className={primary}>Add to calendar</button>
      <button onClick={() => setSkipped(true)} className={secondary}>Enter now</button>
    </main>
  );
}