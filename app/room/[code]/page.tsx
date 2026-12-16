"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const code = String(params.code).toUpperCase();

  const [status, setStatus] = useState<"connecting" | "connected" | "error">("connecting");
  const [people, setPeople] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const clientId = crypto.randomUUID();

    const channel = supabase.channel(`room:${code}`, {
      config: { presence: { key: clientId } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        setPeople(Object.keys(channel.presenceState()).length);
      })
      .subscribe(async (state) => {
        if (state === "SUBSCRIBED") {
          setStatus("connected");
          await channel.track({ joinedAt: Date.now() });
        } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus("error");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [code]);

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="min-h-screen bg-[#faf6f3] text-[#1f1b1a]">
      <header className="border-b border-stone-200/70 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Duoscrolls
          </Link>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-stone-100 px-3 py-1 font-mono text-sm tracking-widest">
              {code}
            </span>
            <button
              onClick={copyLink}
              className="rounded-full bg-[#1f1b1a] px-4 py-1.5 text-sm font-medium text-white hover:bg-stone-700"
            >
              {copied ? "Copied!" : "Copy invite link"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">
        <div className="mb-4 flex items-center gap-4 text-sm text-stone-600">
          <span className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                status === "connected"
                  ? "bg-[#7fa38a]"
                  : status === "error"
                  ? "bg-red-500"
                  : "bg-amber-400"
              }`}
            />
            {status === "connected"
              ? "Connected"
              : status === "error"
              ? "Connection error"
              : "Connecting..."}
          </span>
          <span>
            {people} {people === 1 ? "person" : "people"} in the room
          </span>
        </div>

        <div className="flex aspect-video items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white text-stone-500">
          Player coming in the next step
        </div>
      </main>
    </div>
  );
}