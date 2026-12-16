"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type YTPlayer = {
  loadVideoById: (videoId: string) => void;
  destroy: () => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (el: HTMLElement, opts: object) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadYouTubeApi(): Promise<void> {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve();
      return;
    }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (previous) previous();
      resolve();
    };
    if (!document.getElementById("youtube-iframe-api")) {
      const script = document.createElement("script");
      script.id = "youtube-iframe-api";
      script.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(script);
    }
  });
}

function extractVideoId(input: string): string | null {
  const text = input.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  try {
    const url = new URL(text);
    const host = url.hostname.replace("www.", "").replace("m.", "");
    if (host === "youtu.be") {
      const id = url.pathname.slice(1).split("/")[0];
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "music.youtube.com") {
      const v = url.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const parts = url.pathname.split("/").filter(Boolean);
      if (["shorts", "embed", "live"].includes(parts[0]) && /^[\w-]{11}$/.test(parts[1] || "")) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const code = String(params.code).toUpperCase();

  const [status, setStatus] = useState<"connecting" | "connected" | "error">("connecting");
  const [people, setPeople] = useState(1);
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const [hasVideo, setHasVideo] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const currentVideoRef = useRef<string | null>(null);

  const showVideo = useCallback(async (videoId: string) => {
    currentVideoRef.current = videoId;
    setHasVideo(true);

    if (playerRef.current) {
      playerRef.current.loadVideoById(videoId);
      return;
    }

    await loadYouTubeApi();

    if (playerRef.current) {
      playerRef.current.loadVideoById(videoId);
      return;
    }
    const container = containerRef.current;
    if (!container || !window.YT) return;

    const el = document.createElement("div");
    container.appendChild(el);

    playerRef.current = new window.YT.Player(el, {
      videoId,
      width: "100%",
      height: "100%",
      playerVars: { playsinline: 1, rel: 0 },
    });
  }, []);

  useEffect(() => {
    const clientId = crypto.randomUUID();

    const channel = supabase.channel(`room:${code}`, {
      config: { presence: { key: clientId } },
    });
    channelRef.current = channel;

    channel
      .on("presence", { event: "sync" }, () => {
        setPeople(Object.keys(channel.presenceState()).length);
      })
      .on("presence", { event: "join" }, ({ key }) => {
        if (key !== clientId && currentVideoRef.current) {
          channel.send({
            type: "broadcast",
            event: "load",
            payload: { videoId: currentVideoRef.current },
          });
        }
      })
      .on("broadcast", { event: "load" }, ({ payload }) => {
        if (payload && typeof payload.videoId === "string") {
          showVideo(payload.videoId);
        }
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
      channelRef.current = null;
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [code, showVideo]);

  function submitLink() {
    const id = extractVideoId(link);
    if (!id) {
      setLinkError("That doesn't look like a YouTube link.");
      return;
    }
    setLinkError("");
    setLink("");
    showVideo(id);
    channelRef.current?.send({
      type: "broadcast",
      event: "load",
      payload: { videoId: id },
    });
  }

  async function copyInvite() {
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
              onClick={copyInvite}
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

        <div className="mb-4 flex gap-2">
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitLink();
            }}
            placeholder="Paste a YouTube link"
            className="flex-1 rounded-full border border-stone-300 bg-white px-5 py-3 text-sm outline-none focus:border-[#c4766e]"
          />
          <button
            onClick={submitLink}
            className="rounded-full bg-[#c4766e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#a85f58]"
          >
            Play
          </button>
        </div>
        {linkError && <p className="mb-4 text-sm text-red-600">{linkError}</p>}

        <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
          <div ref={containerRef} className="absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full" />
          {!hasVideo && (
            <div className="absolute inset-0 flex items-center justify-center bg-white text-stone-500">
              Paste a YouTube link above to start
            </div>
          )}
        </div>
      </main>
    </div>
  );
}