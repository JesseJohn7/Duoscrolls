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

type Plan = { at: number; path: string; reminder?: string };

const KEY = "duoscrolls:plans";
const card = "rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5 dark:shadow-none";
const field = "h-11 min-w-0 rounded-xl border border-stone-300 bg-transparent px-3 text-base outline-none focus:border-[#c4766e] dark:border-white/15";
const chip = (on: boolean) =>
  `shrink-0 touch-manipulation rounded-2xl border px-4 py-2 text-center text-sm font-semibold ${on ? "border-[#c4766e] bg-[#c4766e] text-white" : "border-stone-200 dark:border-white/15"}`;
const TIMES = ["19:00", "20:00", "21:00", "22:00"];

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
const clockLabel = (t: string) => new Date(`2000-01-01T${t}`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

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

function EmailReminder({ at, path, onSet }: { at: number; path: string; onSet?: (id: string) => void }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function remind() {
    setBusy(true);
    try {
      const res = await fetch("/api/remind", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), at, path }),
      });
      const data = await res.json();
      if (res.ok) onSet?.(data.id);
      setStatus(res.ok ? "Reminder set. Check spam if you don't see it." : data.error);
    } catch {
      setStatus("Couldn't reach the server.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-3 w-full">
      <div className="flex gap-2">
        <input type="email" aria-label="Your email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${field} flex-1`} />
        <button onClick={remind} disabled={busy} className={`${secondary} disabled:opacity-50`}>Email me</button>
      </div>
      {status && <p role="status" className="mt-2 text-sm text-stone-500">{status}</p>}
    </div>
  );
}

export function SchedulePlanner({ getPath }: { getPath?: () => string }) {
  const [now, setNow] = useState(0);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("21:00");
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

  const days = now
    ? Array.from({ length: 14 }, (_, i) => {
        const d = new Date(now);
        d.setDate(d.getDate() + i);
        return d;
      })
    : [];
  const at = new Date(`${day}T${time}`).getTime();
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
    if (plan.reminder) {
      fetch("/api/remind", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: plan.reminder }) })
        .then((res) => {
          if (!res.ok) setNote("Removed, but the reminder email may still arrive.");
        })
        .catch(() => setNote("Removed, but the reminder email may still arrive."));
    }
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

      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-stone-500">Day</p>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
        {days.map((d, i) => (
          <button key={dayKey(d)} aria-pressed={day === dayKey(d)} onClick={() => setDay(dayKey(d))} className={chip(day === dayKey(d))}>
            <span className="block text-xs font-medium">{i === 0 ? "Today" : d.toLocaleDateString([], { weekday: "short" })}</span>
            <span className="block whitespace-nowrap">{d.toLocaleDateString([], { day: "numeric", month: "short" })}</span>
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-stone-500">Time</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {TIMES.map((t) => (
          <button key={t} aria-pressed={time === t} onClick={() => setTime(t)} className={chip(time === t)}>{clockLabel(t)}</button>
        ))}
        <input type="time" aria-label="Another time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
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
                {p.reminder && " · Email reminder set"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => share(p)} className={primary}>Share invite</button>
                <CopyButton label="Copy code" value={() => codeOf(p)} />
                <CopyButton label="Copy link" value={() => linkFor(p)} />
                <button onClick={() => addToCalendar(p.at, linkFor(p))} className={secondary}>Add to calendar</button>
                <a href={`${p.path}?at=${p.at}`} className={`${secondary} inline-flex items-center`}>Open</a>
                <button onClick={() => remove(p)} className={`${button} text-red-500`}>Remove</button>
              </div>
              {p.at > now && !p.reminder && (
                <EmailReminder at={p.at} path={p.path} onSet={(id) => save((list) => list.map((x) => (x.path === p.path ? { ...x, reminder: id } : x)))} />
              )}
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
      <div className="w-full max-w-sm"><EmailReminder at={state.at} path={location.pathname} /></div>
      <button onClick={() => setSkipped(true)} className={secondary}>Enter now</button>
    </main>
  );
}