"use client";

import { ReactNode, useEffect, useState } from "react";

const button = "h-11 shrink-0 touch-manipulation rounded-full px-5 text-sm font-semibold active:scale-95";
const primary = `${button} bg-[#c4766e] text-white`;
const secondary = `${button} border border-stone-300 dark:border-white/15`;

const format = (at: number) =>
  new Date(at).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

// Puts the watch night in the phone's calendar, which then sends the notification
function addToCalendar(at: number, url: string) {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
  if (!/iPhone|iPad|Macintosh/.test(navigator.userAgent)) {
    const query = new URLSearchParams({
      action: "TEMPLATE",
      text: "Watch night on DuoScrolls",
      dates: `${stamp(at)}/${stamp(at + 2 * 3600_000)}`,
      details: url,
    });
    window.open(`https://calendar.google.com/calendar/render?${query}`, "_blank", "noopener");
    return;
  }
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
const card = "rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5 dark:shadow-none";
const field = "h-11 min-w-0 rounded-xl border border-stone-300 bg-transparent px-3 text-base outline-none focus:border-[#c4766e] dark:border-white/15";
// Plans stay saved until the person removes them
function readPlans(): Plan[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(saved)
      ? saved.filter((p) => Number.isFinite(p?.at) && typeof p.path === "string" && p.path.startsWith("/room/"))
      : [];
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

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function CopyButton({ label, value }: { label: string; value: () => string }) {
  const [done, setDone] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value());
      setDone("Copied ✓");
    } catch {
      setDone("Couldn't copy");
    }
    setTimeout(() => setDone(""), 2000);
  }
  return <button onClick={copy} className={secondary}>{done || label}</button>;
}

export function SchedulePlanner({ getPath }: { getPath?: () => string }) {
  const [now, setNow] = useState(0);
  const [day, setDay] = useState("");
  const [hour, setHour] = useState("9");
  const [minute, setMinute] = useState("00");
  const [period, setPeriod] = useState("PM");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    const load = setTimeout(() => {
      setNow(Date.now());
      setDay(dayKey(new Date()));
      setPlans(readPlans());
    }, 0);
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(load);
      clearInterval(timer);
    };
  }, []);

  const hour24 = (Number(hour) % 12) + (period === "PM" ? 12 : 0);
  const at = new Date(`${day}T${String(hour24).padStart(2, "0")}:${minute}`).getTime();
  const valid = at > now;

  // Reads storage first so another tab's plans aren't overwritten
  function save(change: (list: Plan[]) => Plan[]) {
    const next = change(readPlans()).sort((x, y) => x.at - y.at);
    writePlans(next);
    setPlans(next);
  }

  function create() {
    if (!valid) return setNote("Pick a time in the future.");
    const path = getPath ? getPath() : location.pathname;
    save((list) => [...list.filter((p) => p.path !== path), { at, path }]);
    setNote("Saved. Now send the invite to your person.");
  }

  function remove(plan: Plan) {
    save((list) => list.filter((p) => p.path !== plan.path));
  }

  const linkFor = (p: Plan) => `${location.origin}${p.path}?at=${p.at}`;
  const codeOf = (p: Plan) => p.path.split("/").pop() || "";

  async function share(p: Plan) {
    const text = `Watch with me on DuoScrolls, ${format(p.at)}. Room code: ${codeOf(p)}`;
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
    <section className={card}>
      <h2 className="text-lg font-semibold">Plan a watch night</h2>

      <label className="mt-4 block text-sm font-medium">
        Day
        <input type="date" min={now ? dayKey(new Date(now)) : undefined} value={day} onChange={(e) => setDay(e.target.value)} className={`${field} mt-1 block w-full`} />
      </label>
      <p className="mt-3 text-sm font-medium">Time</p>
      <div className="mt-1 grid grid-cols-3 gap-2">
        <select aria-label="Hour" value={hour} onChange={(e) => setHour(e.target.value)} className={field}>
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i + 1)}>{i + 1}</option>)}
        </select>
        <select aria-label="Minute" value={minute} onChange={(e) => setMinute(e.target.value)} className={field}>
          {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map((m) => <option key={m}>{m}</option>)}
        </select>
        <select aria-label="AM or PM" value={period} onChange={(e) => setPeriod(e.target.value)} className={field}>
          <option>AM</option>
          <option>PM</option>
        </select>
      </div>

      <button onClick={create} disabled={!valid} className={`${primary} mt-4 w-full disabled:opacity-50`}>
        {valid ? `Schedule for ${format(at)}` : "Pick a future time"}
      </button>
      {note && <p role="status" className="mt-2 text-sm text-stone-500">{note}</p>}

      {plans.length > 0 && (
        <ul className="mt-5 space-y-3">
          {plans.map((p) => (
            <li key={p.path} className="rounded-2xl border border-stone-200 p-4 dark:border-white/10">
              <p className="font-semibold">{format(p.at)}</p>
              <p className="mt-1 text-sm text-stone-500">
                Room <span className="font-mono tracking-widest">{codeOf(p)}</span>
                {p.at <= now && " · Started"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => share(p)} className={primary}>Share invite</button>
                <CopyButton label="Copy code" value={() => codeOf(p)} />
                <CopyButton label="Copy link" value={() => linkFor(p)} />
                <button onClick={() => addToCalendar(p.at, linkFor(p))} className={secondary}>Remind me</button>
                <a href={`${p.path}?at=${p.at}`} className={`${secondary} inline-flex items-center`}>Open</a>
                <button onClick={() => remove(p)} className={`${button} text-red-500`}>Remove</button>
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
      <button onClick={() => addToCalendar(state.at, location.href)} className={primary}>Remind me</button>
      <button onClick={() => setSkipped(true)} className={secondary}>Enter now</button>
    </main>
  );
}