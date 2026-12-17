"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import { SchedulePlanner } from "@/components/Schedule";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

export default function AppHome() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");

  function createRoom() {
    router.push(`/room/${makeCode()}`);
  }

  function joinRoom() {
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError("Room codes are 6 characters long.");
      return;
    }
    setError("");
    router.push(`/room/${code}`);
  }

  return (
    <div className="relative isolate min-h-dvh bg-[#faf6f3] text-[#1f1b1a] dark:bg-[#14110f] dark:text-stone-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(196,118,110,0.14),transparent)]" />

      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-[#faf6f3]/80 backdrop-blur-md dark:border-white/10 dark:bg-[#14110f]/80">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4 sm:px-5">
          <Link href="/" className="text-base font-bold tracking-tight sm:text-lg">
            Duoscrolls
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-5 sm:py-20">
        <div className="text-center sm:text-left">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Watch together
          </h1>
          <p className="mt-3 max-w-md text-base text-stone-600 sm:text-lg dark:text-stone-400">
            Start a new room, or join one with the code your partner sent you.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-14 sm:grid-cols-2 sm:gap-5">
          <div className="flex flex-col rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-7 dark:border-white/10 dark:bg-white/5 dark:shadow-none">
            <h2 className="text-lg font-semibold">Create a room</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              You get a 6-character code to share with your partner.
            </p>
            <button
              onClick={createRoom}
              className="mt-6 h-12 w-full touch-manipulation rounded-full bg-[#c4766e] px-5 font-semibold text-white transition hover:bg-[#a85f58] active:scale-[0.98]"
            >
              Create room
            </button>
          </div>

          <div className="flex flex-col rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-7 dark:border-white/10 dark:bg-white/5 dark:shadow-none">
            <h2 className="text-lg font-semibold">Join a room</h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              Enter the code your partner sent you.
            </p>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") joinRoom();
              }}
              maxLength={6}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder="ABC123"
              className="mt-5 h-12 w-full rounded-xl border border-stone-300 bg-transparent px-4 text-center font-mono text-lg uppercase tracking-[0.3em] outline-none transition placeholder:text-stone-400 focus:border-[#c4766e] dark:border-white/15 dark:placeholder:text-stone-600"
            />
            {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
            <button
              onClick={joinRoom}
              className="mt-4 h-12 w-full touch-manipulation rounded-full bg-[#1f1b1a] px-5 font-semibold text-white transition hover:bg-stone-700 active:scale-[0.98] dark:bg-stone-100 dark:text-[#1f1b1a] dark:hover:bg-white"
            >
              Join room
            </button>
          </div>
        </div>

        <div className="mt-4 sm:mt-5">
          <SchedulePlanner getPath={() => `/room/${makeCode()}`} />
        </div>
      </main>
    </div>
  );
}