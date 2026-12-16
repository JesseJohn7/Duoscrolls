import Link from "next/link";

function Phone({ who, time, tilt }: { who: string; time: string; tilt: string }) {
  return (
    <div
      className={`w-44 shrink-0 rounded-[2rem] bg-[#1f1b1a] p-1.5 shadow-2xl shadow-stone-400/40 sm:w-52 ${tilt}`}
    >
      <div className="overflow-hidden rounded-[1.6rem] bg-white">
        <div className="flex items-center justify-between px-3 py-2 text-[10px] font-medium text-stone-500">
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
          <div className="h-2 w-3/4 rounded bg-stone-200" />
          <div className="mt-1.5 h-2 w-1/2 rounded bg-stone-100" />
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
    title: "Shared queue",
    text: "Build a watchlist together and move to the next video at the same time.",
    points: ["Both of you can add links", "Reorder before you play", "Next video loads for both"],
  },
  {
    n: "03",
    title: "Join in seconds",
    text: "No heavy setup. Share a link and you are in the same room.",
    points: ["Works in any modern browser", "Phone or computer", "Nothing to download"],
  },
  {
    n: "04",
    title: "More platforms soon",
    text: "YouTube comes first because it is the smoothest. More players plug into the same room.",
    points: ["TikTok next", "Vimeo and others after", "Voice chat while you watch"],
  },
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
    q: "Do I need an account?",
    a: "The goal is no. Open the app, create a room and share the link.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-[#1f1b1a]">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-stone-200/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Duoscrolls
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-stone-600 sm:flex">
            <a href="#how" className="hover:text-[#1f1b1a]">How it works</a>
            <a href="#features" className="hover:text-[#1f1b1a]">Features</a>
            <a href="#faq" className="hover:text-[#1f1b1a]">FAQ</a>
          </nav>
          <Link
            href="/app"
            className="rounded-full bg-[#1f1b1a] px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
          >
            Create a room
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-[#f7efeb] to-white" />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 text-center sm:pt-24">
          <a
            href="#how"
            className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600"
          >
            <span className="rounded-full bg-[#c4766e] px-2 py-0.5 text-white">New</span>
            YouTube sync is live
            <span aria-hidden>→</span>
          </a>

          <h1 className="mx-auto mt-6 max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-7xl">
            Scroll together.
            <br />
            <span className="text-[#c4766e]">Miles apart.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-lg text-stone-600">
            Watch videos in perfect sync with the person you miss. One room, two screens, the same
            moment.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/app"
              className="rounded-full bg-[#c4766e] px-7 py-3 font-semibold text-white hover:bg-[#a85f58]"
            >
              Start a room
            </Link>
            <a
              href="#how"
              className="rounded-full border border-stone-300 px-7 py-3 font-semibold text-stone-800 hover:bg-stone-50"
            >
              See how it works
            </a>
          </div>

          <p className="mt-4 text-xs text-stone-500">Free to try · Works in your browser · No app to install</p>

          <div className="mt-14 flex items-center justify-center gap-4 sm:gap-8">
            <Phone who="You" time="1:24" tilt="-rotate-3" />
            <Phone who="Her" time="1:24" tilt="rotate-3" />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-t border-stone-200/70 bg-[#faf6f3] py-20">
        <div className="mx-auto max-w-6xl px-5">
          <p className="text-sm font-medium italic text-[#c4766e]">How it works</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            From room to watching together
          </h2>

          <ol className="mt-10 grid gap-5 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-stone-200 bg-white p-6">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3e1de] text-sm font-bold text-[#a85f58]">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Made for two</h2>
          <p className="mt-3 max-w-xl text-stone-600">
            Everything you need to share a video night across any distance.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {features.map((f) => (
              <div key={f.n} className="rounded-2xl border border-stone-200 p-7">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold">{f.title}</h3>
                  <span className="font-mono text-sm text-stone-400">{f.n}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{f.text}</p>
                <ul className="mt-4 space-y-2 text-sm text-stone-700">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-center gap-2">
                      <span className="text-[#7fa38a]">✓</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="bg-[#1f1b1a] py-20 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <p className="text-sm font-medium italic text-[#d79a92]">Simple by design</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Your videos stay on their original platform
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {[
              ["No re-hosting", "Each of you streams from YouTube directly. Nothing is copied or stored by Duoscrolls."],
              ["Signals only", "The only thing shared between you is play, pause and the current time."],
              ["Private rooms", "Only people with your room link or code can join."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <h3 className="font-semibold">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Common questions</h2>
          <div className="mt-8 divide-y divide-stone-200 border-y border-stone-200">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                  {f.q}
                  <span className="ml-4 text-[#c4766e] transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-stone-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-6xl rounded-3xl bg-[#c4766e] px-6 py-14 text-center text-white">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Distance is just a number.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[#f7e6e3]">
            Make a room, send the link and press play together.
          </p>
          <Link
            href="/app"
            className="mt-7 inline-block rounded-full bg-white px-7 py-3 font-semibold text-[#a85f58] hover:bg-[#faf1ef]"
          >
            Start a room
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 text-sm text-stone-500 sm:flex-row">
          <span className="font-semibold text-[#1f1b1a]">Duoscrolls</span>
          <span>© 2026 Duoscrolls. Watch together, from anywhere.</span>
        </div>
      </footer>
    </div>
  );
}