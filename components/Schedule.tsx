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

type Plan = { at: number; path: string };

const KEY = "duoscrolls:plans";
// Plans stay listed for 3 hours after they start, so late arrivals can still open them
const active = (p: Plan) => typeof p?.at === "number" && typeof p.path === "string" && p.path.startsWith("/room/") && p.at > Date.now() - 3 * 3600_000;

function readPlans(): Plan[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(active).sort((x, y) => x.at - y.at) : [];
  } catch {
    return [];
  }
}

function writePlans(plans: Plan[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(plans));
  } catch {
    // Storage blocked: the plan still works for this visit
  }
}

function tonight(daysAhead: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(21, 0, 0, 0);
  return d;
}

// datetime-local wants local time, not UTC
const toInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function SchedulePlanner({ getPath }: { getPath?: () => string }) {
  const [time, setTime] = useState("");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    const load = setTimeout(() => setPlans(readPlans()), 0);
    return () => clearTimeout(load);
  }, []);

  function save(next: Plan[]) {
    setPlans(next);
    writePlans(next);
  }

  function create() {
    const at = new Date(time).getTime();
    if (!at || at <= Date.now()) {
      setNote("Pick a time in the future.");
      return;
    }
    const path = getPath ? getPath() : location.pathname;
    save([...plans.filter((p) => p.path !== path), { at, path }].sort((x, y) => x.at - y.at));
    setTime("");
    setNote("Saved. Now send the invite to your person.");
  }

  const linkFor = (p: Plan) => `${location.origin}${p.path}?at=${p.at}`;

  async function share(p: Plan) {
    const text = `Watch with me on DuoScrolls, ${format(p.at)}`;
    try {
      if (navigator.share) await navigator.share({ text, url: linkFor(p) });
      else {
        await navigator.clipboard.writeText(`${text}\n${linkFor(p)}`);
        setNote("Invite copied");
      }
    } catch {
      // Share sheet closed
    }
  }

  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5 dark:shadow-none">
      <h2 className="text-lg font-semibold">Plan a watch night</h2>
      <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">Pick a time, then send the invite.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => setTime(toInput(tonight(0)))} className={secondary}>Tonight 9 PM</button>
        <button onClick={() => setTime(toInput(tonight(1)))} className={secondary}>Tomorrow 9 PM</button>
      </div>
      <label className="mt-3 block text-sm font-medium">
        Date and time
        <input
          type="datetime-local"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="mt-1 h-12 w-full min-w-0 rounded-xl border border-stone-300 bg-transparent px-4 text-base dark:border-white/15"
        />
      </label>
      <button onClick={create} className={`${primary} mt-3 w-full`}>Schedule</button>
      {note && <p role="status" className="mt-2 text-sm text-stone-500">{note}</p>}

      {plans.length > 0 && (
        <ul className="mt-4 space-y-3">
          {plans.map((p) => (
            <li key={p.path} className="rounded-2xl border border-stone-200 p-3 dark:border-white/10">
              <p className="text-sm font-semibold">{format(p.at)}</p>
              <p className="text-xs text-stone-500">Room {p.path.split("/").pop()}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button onClick={() => share(p)} className={primary}>Share invite</button>
                <button onClick={() => addToCalendar(p.at, linkFor(p))} className={secondary}>Add to calendar</button>
                <a href={`${p.path}?at=${p.at}`} className={`${secondary} inline-flex items-center`}>Open</a>
                <button onClick={() => save(plans.filter((x) => x.path !== p.path))} className={`${button} text-stone-500`}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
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