"use client";

import ThemeToggle from "@/components/ThemeToggle";

export type GateStatus = "checking" | "ready" | "empty" | "error";

export default function EnterGate({
  code,
  name,
  status,
  onNameChange,
  onEnter,
  onRecheck,
  onBack,
}: {
  code: string;
  name: string;
  status: GateStatus;
  onNameChange: (value: string) => void;
  onEnter: () => void;
  onRecheck: () => void;
  onBack: () => void;
}) {
  const failed = status === "empty" || status === "error";

  return (
    <div className="relative isolate flex min-h-dvh items-center justify-center bg-[#faf6f3] px-4 py-10 text-[#1f1b1a] dark:bg-[#14110f] dark:text-stone-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(196,118,110,0.16),transparent)]" />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-7 text-center shadow-xl shadow-stone-200/60 sm:p-9 dark:border-white/10 dark:bg-white/5 dark:shadow-none">
        {failed ? (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#c4766e]/15 text-[#b5605a] dark:text-[#e3a199]">
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6 fill-none stroke-current"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m21 21-4.3-4.3M8.5 8.5l5 5M13.5 8.5l-5 5" />
              </svg>
            </div>
            <h1 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
              {status === "empty" ? "Room not found" : "Can't reach the room"}
            </h1>
            <p className="mt-2 font-mono text-2xl tracking-[0.3em]">{code}</p>
            <p className="mt-3 text-sm leading-relaxed text-stone-500 dark:text-stone-400">
              {status === "empty"
                ? "Nobody is in this room right now. Check the code, or ask your partner to open the room first."
                : "We couldn't connect. Check your internet and try again."}
            </p>
            <button
              onClick={onRecheck}
              className="mt-6 h-12 w-full touch-manipulation rounded-full bg-[#c4766e] px-5 font-semibold text-white transition hover:bg-[#a85f58] active:scale-[0.98]"
            >
              Try again
            </button>
            <button
              onClick={onBack}
              className="mt-2 h-12 w-full touch-manipulation rounded-full border border-stone-300 px-5 font-semibold transition hover:bg-stone-50 active:scale-[0.98] dark:border-white/15 dark:hover:bg-white/5"
            >
              Back to start
            </button>
          </>
        ) : (
          <>
            <p className="text-sm font-medium italic text-[#c4766e]">Duoscrolls</p>
            <h1 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">You&apos;re in room</h1>
            <p className="mt-2 font-mono text-3xl tracking-[0.3em] sm:text-4xl">{code}</p>
            <input
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && status === "ready") onEnter();
              }}
              maxLength={20}
              placeholder="Your name"
              className="mt-7 h-12 w-full rounded-xl border border-stone-300 bg-transparent px-4 text-center text-base outline-none transition placeholder:text-stone-400 focus:border-[#c4766e] dark:border-white/10 dark:bg-white/5 dark:placeholder:text-stone-500"
            />
            <button
              onClick={onEnter}
              disabled={status === "checking"}
              className="mt-3 flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-[#c4766e] px-5 font-semibold text-white transition hover:bg-[#a85f58] active:scale-[0.98] disabled:opacity-70"
            >
              {status === "checking" ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Checking room...
                </>
              ) : (
                "Enter room"
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}