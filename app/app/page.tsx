"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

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
    <div className="min-h-screen bg-[#faf6f3] text-[#1f1b1a]">
      <header className="border-b border-stone-200/70 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Duoscrolls
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-16">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Watch together</h1>
        <p className="mt-2 text-stone-600">
          Start a new room, or join one with a code from your partner.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Create a room</h2>
            <p className="mt-2 text-sm text-stone-600">
              You get a 6-character code to share with your partner.
            </p>
            <button
              onClick={createRoom}
              className="mt-6 w-full rounded-full bg-[#c4766e] px-5 py-3 font-semibold text-white hover:bg-[#a85f58]"
            >
              Create room
            </button>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Join a room</h2>
            <p className="mt-2 text-sm text-stone-600">Enter the code your partner sent you.</p>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") joinRoom();
              }}
              maxLength={6}
              placeholder="ABC123"
              className="mt-6 w-full rounded-xl border border-stone-300 px-4 py-3 text-center font-mono text-lg uppercase tracking-widest outline-none focus:border-[#c4766e]"
            />
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            <button
              onClick={joinRoom}
              className="mt-4 w-full rounded-full bg-[#1f1b1a] px-5 py-3 font-semibold text-white hover:bg-stone-700"
            >
              Join room
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}