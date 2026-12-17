"use client";

import ThemeToggle from "@/components/ThemeToggle";

export default function EnterGate({
  code,
  name,
  onNameChange,
  onEnter,
}: {
  code: string;
  name: string;
  onNameChange: (value: string) => void;
  onEnter: () => void;
}) {
  return (
    <div className="relative isolate flex min-h-dvh items-center justify-center bg-[#faf6f3] px-4 py-10 text-[#1f1b1a] dark:bg-[#14110f] dark:text-stone-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(196,118,110,0.16),transparent)]" />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-7 text-center shadow-xl shadow-stone-200/60 sm:p-9 dark:border-white/10 dark:bg-white/5 dark:shadow-none">
        <p className="text-sm font-medium italic text-[#c4766e]">Duoscrolls</p>
        <h1 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">You&apos;re in room</h1>
        <p className="mt-2 font-mono text-3xl tracking-[0.3em] sm:text-4xl">{code}</p>
        <input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEnter();
          }}
          maxLength={20}
          placeholder="Your name"
          className="mt-7 h-12 w-full rounded-xl border border-stone-300 bg-transparent px-4 text-center text-base outline-none transition placeholder:text-stone-400 focus:border-[#c4766e] dark:border-white/10 dark:bg-white/5 dark:placeholder:text-stone-500"
        />
        <button
          onClick={onEnter}
          className="mt-3 h-12 w-full touch-manipulation rounded-full bg-[#c4766e] px-5 font-semibold text-white transition hover:bg-[#a85f58] active:scale-[0.98]"
        >
          Enter room
        </button>
      </div>
    </div>
  );
}