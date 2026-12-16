import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import InstallApp from "@/components/InstallApp";
import { Reveal, SmoothScroll } from "@/components/Motion";

function Phone({ who, time, tilt, delay }: { who: string; time: string; tilt: string; delay: string }) {
  return (
    <div
      style={{ animationDelay: delay }}
      className={`w-36 shrink-0 animate-[float_7s_ease-in-out_infinite] rounded-[2rem] bg-[#1f1b1a] p-1.5 shadow-2xl shadow-stone-400/40 sm:w-52 dark:bg-stone-700 dark:shadow-black/50 ${tilt}`}
    >
      <div className="overflow-hidden rounded-[1.6rem] bg-white dark:bg-[#1f1b1a]">
        <div className="flex items-center justify-between px-3 py-2 text-[10px] font-medium text-stone-500 dark:text-stone-400">
          <span>{who}</span>
          <span className="flex items-center gap-1">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7fa38a] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#7fa38a]" />
            </span>
            In sync
          </span>
        </div>

        <div className="relative mx-2 aspect-[9/14] overflow-hidden rounded-2xl">
          <svg
            viewBox="0 0 180 280"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
            aria-hidden
          >
            <defs>
              <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6f78a0" />
                <stop offset="0.45" stopColor="#d9a19a" />
                <stop offset="0.75" stopColor="#f0c9a6" />
              </linearGradient>
              <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#fff3dc" stopOpacity="1" />
                <stop offset="0.5" stopColor="#f7d9b0" stopOpacity="0.6" />
                <stop offset="1" stopColor="#f7d9b0" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#c9a6a0" />
                <stop offset="1" stopColor="#4a4f6e" />
              </linearGradient>
            </defs>
            <rect width="180" height="280" fill="url(#sky)" />
            <circle cx="95" cy="150" r="60" fill="url(#sun)" />
            <circle cx="95" cy="150" r="12" fill="#fff1d6" />
            <path d="M0 165 L30 135 L52 152 L85 118 L120 156 L150 138 L180 160 L180 190 L0 190 Z" fill="#8a82a3" />
            <path d="M0 180 L40 150 L70 172 L105 140 L140 174 L180 152 L180 205 L0 205 Z" fill="#5f6488" />
            <path d="M0 196 L35 178 L75 196 L115 174 L180 200 L180 215 L0 215 Z" fill="#3f4468" />
            <rect y="212" width="180" height="68" fill="url(#lake)" />
            <ellipse cx="95" cy="228" rx="10" ry="2.5" fill="#fff1d6" opacity="0.55" />
            <ellipse cx="95" cy="238" rx="22" ry="2" fill="#f7d9b0" opacity="0.25" />
            <path d="M0 255 Q45 240 90 252 T180 246 L180 280 L0 280 Z" fill="#262a45" />
          </svg>

          <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/45 to-transparent px-2.5 pb-6 pt-2">
            <p className="text-[10px] font-semibold leading-tight text-white">Dusk over the mountains</p>
            <p className="text-[9px] text-white/70">Nature Reel · 4K</p>
          </div>

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2.5 pb-2 pt-8">
            <div className="h-1 w-full rounded-full bg-white/30">
              <div className="h-1 w-2/5 rounded-full bg-[#e08a7f]" />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[9px] text-white/85">
              <span className="flex items-center gap-1">
                <svg viewBox="0 0 24 24" className="h-3 w-3 fill-current">
                  <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
                </svg>
                {time} / 3:12
              </span>
              <span>HD</span>
            </div>
          </div>
        </div>

        <div className="px-3 pb-3 pt-2.5">
          <div className="h-2 w-3/4 rounded bg-stone-200 dark:bg-white/10" />
          <div className="mt-1.5 h-2 w-1/2 rounded bg-stone-100 dark:bg-white/5" />
        </div>
      </div>
    </div>
  );
}

const steps = [
  {
    title: "Make a room",
    text: "Create a room and send your partner the link or the short room code.",
  },
  {
    title: "Paste a video",
    text: "Drop in a YouTube link. It opens on both screens at the same moment.",
  },
  {
    title: "Watch together",
    text: "Play, pause or skip ahead. The other screen follows you instantly.",
  },
];

const features = [
  {
    n: "01",
    title: "Perfect sync",
    text: "Play, pause and seek are shared between both screens, and drift is corrected automatically.",
    points: ["Works across different countries", "Auto re-sync when timing drifts", "Either person can control playback"],
  },
  {
    n: "02",
    title: "Live room",
    text: "See who is in the room, and get told the moment someone joins, leaves or changes the video.",
    points: ["Join and leave notices", "Change the video without leaving", "Emoji reactions for both screens"],
  },
  {
    n: "03",
    title: "Join in seconds",
    text: "No heavy setup. Share a link and you are in the same room.",
    points: ["Works in any modern browser", "Phone or computer", "Install it like an app"],
  },
  {
    n: "04",
    title: "More platforms soon",
    text: "YouTube comes first because it is the smoothest. More players plug into the same room.",
    points: ["TikTok next", "Vimeo and others after", "Voice chat while you watch"],
  },
];

const trust = [
  ["No re-hosting", "Each of you streams from YouTube directly. Nothing is copied or stored by Duoscrolls."],
  ["Signals only", "The only thing shared between you is play, pause and the current time."],
  ["Private rooms", "Only people with your room link or code can join."],
];

const faqs = [
  {
    q: "Do the videos get copied or re-hosted?",
    a: "No. Each of you loads the video from the original platform. Duoscrolls only shares the play, pause and seek signals between you.",
  },
  {
    q: "Which platforms work?",
    a: "YouTube works first. TikTok and other platforms with embeddable players are planned.",
  },
  {
    q: "Can we browse a feed together?",
    a: "Not yet. Videos start from links that either of you adds to the room.",
  },
  {
    q: "What if the sync drifts?",
    a: "Small drift is normal on slow connections. Duoscrolls re-syncs both players when the gap gets too big.",
  },
  {
    q: "Can I install it like an app?",
    a: "Yes. On Android or desktop Chrome, tap Install app at the top of this page. On iPhone, tap the Share button in Safari, then Add to Home Screen. Either way you get a real icon that opens full screen. It still needs the internet to sync with your partner.",
  },
  {
    q: "Do I need an account?",
    a: "No. Open the app, create a room and share the link.",
  },
];

export default function Home() {
  return (
    <div className="relative isolate min-h-dvh bg-white text-[#1f1b1a] dark:bg-[#14110f] dark:text-stone-100">
      <SmoothScroll />

      {/* Page glow, runs behind the nav so the nav matches the page */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem]">
        <div className="absolute inset-0 bg-gradient-to-b from-[#f7efeb] to-white transition-opacity duration-500 dark:opacity-0" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#2a1f1d] to-[#14110f] opacity-0 transition-opacity duration-500 dark:opacity-100" />
      </div>

      {/* Nav */}
      <header>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
          <Link href="/" className="text-base font-bold tracking-tight sm:text-lg">
            Duoscrolls
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-stone-600 md:flex dark:text-stone-400">
            <a href="#how" className="transition hover:text-[#1f1b1a] dark:hover:text-white">How it works</a>
            <a href="#features" className="transition hover:text-[#1f1b1a] dark:hover:text-white">Features</a>
            <a href="#faq" className="transition hover:text-[#1f1b1a] dark:hover:text-white">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <InstallApp />
            <Link
              href="/app"
              className="inline-flex h-9 items-center rounded-full bg-[#c4766e] px-5 text-sm font-semibold text-white transition hover:bg-[#a85f58] active:scale-95"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-12 text-center sm:px-5 sm:pt-20">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
              <span className="rounded-full bg-[#c4766e] px-2 py-0.5 text-white">New</span>
              YouTube sync is live
            </span>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="mx-auto mt-6 max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-7xl">
              Scroll together.
              <br />
              <span className="text-[#c4766e]">Miles apart.</span>
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mx-auto mt-6 max-w-xl text-base text-stone-600 sm:text-lg dark:text-stone-400">
              Watch videos in perfect sync with the person you miss. One room, two screens, the same
              moment.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div className="mt-8 flex justify-center">
              <Link
                href="/app"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#c4766e] px-8 text-base font-semibold text-white shadow-lg shadow-[#c4766e]/25 transition hover:bg-[#a85f58] active:scale-95"
              >
                Get started
                <span aria-hidden>→</span>
              </Link>
            </div>
          </Reveal>

          <Reveal delay={300}>
            <p className="mt-4 text-xs text-stone-500">
              Free to try · Works in your browser · Install it like an app
            </p>
          </Reveal>

          <div className="mt-14 flex items-center justify-center gap-3 sm:gap-8">
            <Reveal delay={400}>
              <Phone who="You" time="1:24" tilt="-rotate-3" delay="0s" />
            </Reveal>
            <Reveal delay={550}>
              <Phone who="Her" time="1:24" tilt="rotate-3" delay="-3s" />
            </Reveal>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how"
        className="border-t border-stone-200/70 bg-[#faf6f3] py-16 transition-colors sm:py-20 dark:border-white/10 dark:bg-[#1a1614]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <Reveal>
            <p className="text-sm font-medium italic text-[#c4766e]">How it works</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              From room to watching together
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-5">
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 120} className="h-full">
                <div className="h-full rounded-2xl border border-stone-200 bg-white p-6 dark:border-white/10 dark:bg-white/5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3e1de] text-sm font-bold text-[#a85f58] dark:bg-[#c4766e]/20 dark:text-[#e3a199]">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Made for two</h2>
            <p className="mt-3 max-w-xl text-stone-600 dark:text-stone-400">
              Everything you need to share a video night across any distance.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5">
            {features.map((f, i) => (
              <Reveal key={f.n} delay={(i % 2) * 120} className="h-full">
                <div className="h-full rounded-2xl border border-stone-200 p-6 sm:p-7 dark:border-white/10 dark:bg-white/5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold">{f.title}</h3>
                    <span className="font-mono text-sm text-stone-400 dark:text-stone-500">{f.n}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{f.text}</p>
                  <ul className="mt-4 space-y-2 text-sm text-stone-700 dark:text-stone-300">
                    {f.points.map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <span className="text-[#7fa38a]">✓</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="bg-[#1f1b1a] py-16 text-white transition-colors sm:py-20 dark:bg-[#1a1614]">
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <Reveal>
            <p className="text-sm font-medium italic text-[#d79a92]">Simple by design</p>
            <h2 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              Your videos stay on their original platform
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-5">
            {trust.map(([t, d], i) => (
              <Reveal key={t} delay={i * 120} className="h-full">
                <div className="h-full rounded-2xl border border-white/10 bg-white/5 p-6">
                  <h3 className="font-semibold">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-300">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-5">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Common questions</h2>
          </Reveal>
          <Reveal delay={120}>
            <div className="mt-8 divide-y divide-stone-200 border-y border-stone-200 dark:divide-white/10 dark:border-white/10">
              {faqs.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                    {f.q}
                    <span className="ml-4 text-[#c4766e] transition-transform duration-300 group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{f.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-16 sm:px-5 sm:pb-20">
        <Reveal>
          <div className="mx-auto max-w-6xl rounded-3xl bg-[#c4766e] px-6 py-12 text-center text-white sm:py-14">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Distance is just a number.</h2>
            <p className="mx-auto mt-3 max-w-md text-[#f7e6e3]">
              Make a room, send the link and press play together.
            </p>
            <Link
              href="/app"
              className="mt-7 inline-flex h-12 items-center rounded-full bg-white px-8 font-semibold text-[#a85f58] transition hover:bg-[#faf1ef] active:scale-95"
            >
              Get started
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 py-8 dark:border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-sm text-stone-500 sm:flex-row sm:px-5 dark:text-stone-400">
          <span className="font-semibold text-[#1f1b1a] dark:text-stone-100">Duoscrolls</span>
          <span>© 2026 Duoscrolls. Watch together, from anywhere.</span>
        </div>
      </footer>
    </div>
  );
}