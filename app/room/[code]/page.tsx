"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type YTPlayer = {
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  destroy: () => void;
};

type LoadRequest = { videoId: string; startSeconds: number; autoplay: boolean };

declare global {
  interface Window {
    YT?: {
      Player: new (el: HTMLElement, opts: object) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const REACTIONS = ["❤️", "😂", "😮", "🔥", "👏"];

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

function applyLoad(p: YTPlayer, r: LoadRequest) {
  if (r.autoplay) {
    p.loadVideoById({ videoId: r.videoId, startSeconds: r.startSeconds });
  } else {
    p.cueVideoById({ videoId: r.videoId, startSeconds: r.startSeconds });
  }
}

function RoomInner() {
  const params = useParams<{ code: string }>();
  const code = String(params.code).toUpperCase();

  const [entered, setEntered] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"connecting" | "connected" | "error">("connecting");
  const [members, setMembers] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const [hasVideo, setHasVideo] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [floaters, setFloaters] = useState<{ id: number; emoji: string; left: number }[]>([]);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const currentVideoRef = useRef<string | null>(null);
  const pendingRef = useRef<LoadRequest | null>(null);
  const creatingRef = useRef(false);
  const nameRef = useRef("Guest");
  const ignoreUntilRef = useRef(0);
  const leaderRef = useRef(false);
  const lastTimeRef = useRef(0);
  const lastTickRef = useRef(0);
  const lastBeatRef = useRef(0);
  const floaterId = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("duoscrolls-name");
      if (saved) setName(saved);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      setIsHost(localStorage.getItem(`duoscrolls-host-${code}`) === "1");
    } catch {
      setIsHost(false);
    }
  }, [code]);

  const guard = useCallback((ms: number) => {
    ignoreUntilRef.current = Date.now() + ms;
  }, []);

  const send = useCallback((event: string, payload: object) => {
    channelRef.current?.send({ type: "broadcast", event, payload });
  }, []);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const flashSyncing = useCallback(() => {
    setSyncing(true);
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => setSyncing(false), 1200);
  }, []);

  const addFloater = useCallback((emoji: string) => {
    const id = ++floaterId.current;
    const left = 8 + Math.random() * 84;
    setFloaters((f) => [...f, { id, emoji, left }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 2400);
  }, []);

  const handleStateChange = useCallback(
    (state: number) => {
      const p = playerRef.current;
      if (!p) return;
      if (Date.now() < ignoreUntilRef.current) return;
      if (state === 1 || state === 2) {
        leaderRef.current = true;
        send("sync", {
          action: state === 1 ? "play" : "pause",
          time: p.getCurrentTime(),
          by: nameRef.current,
        });
      }
    },
    [send]
  );

  const loadVideo = useCallback(
    async (videoId: string, startSeconds: number, autoplay: boolean) => {
      currentVideoRef.current = videoId;
      setHasVideo(true);
      guard(2500);

      const req: LoadRequest = { videoId, startSeconds, autoplay };

      if (playerRef.current) {
        applyLoad(playerRef.current, req);
        return;
      }

      pendingRef.current = req;
      if (creatingRef.current) return;
      creatingRef.current = true;

      await loadYouTubeApi();

      const container = containerRef.current;
      if (!container || !window.YT) {
        creatingRef.current = false;
        return;
      }

      const el = document.createElement("div");
      container.appendChild(el);

      new window.YT.Player(el, {
        width: "100%",
        height: "100%",
        playerVars: { playsinline: 1, rel: 0 },
        events: {
          onReady: (e: { target: YTPlayer }) => {
            playerRef.current = e.target;
            creatingRef.current = false;
            const pending = pendingRef.current;
            if (pending) {
              pendingRef.current = null;
              applyLoad(e.target, pending);
            }
          },
          onStateChange: (e: { data: number }) => handleStateChange(e.data),
        },
      });
    },
    [guard, handleStateChange]
  );

  const applySync = useCallback(
    (payload: { action?: string; time?: number; by?: string }) => {
      const p = playerRef.current;
      if (!p || !payload) return;
      const time = typeof payload.time === "number" ? payload.time : 0;
      const drift = Math.abs(p.getCurrentTime() - time);
      const who = payload.by || "Your partner";

      if (payload.action === "tick") {
        if (drift > 1.5) {
          guard(1200);
          flashSyncing();
          p.seekTo(time, true);
        }
        return;
      }

      leaderRef.current = false;
      guard(1200);
      flashSyncing();

      if (payload.action === "play") {
        if (drift > 1) p.seekTo(time, true);
        p.playVideo();
        showToast(`${who} pressed play`);
      } else if (payload.action === "pause") {
        p.pauseVideo();
        if (drift > 0.5) p.seekTo(time, true);
        showToast(`${who} paused`);
      } else if (payload.action === "seek") {
        p.seekTo(time, true);
        showToast(`${who} skipped to ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`);
      }
    },
    [guard, flashSyncing, showToast]
  );

  useEffect(() => {
    if (!entered) return;

    const clientId = crypto.randomUUID();
    const channel = supabase.channel(`room:${code}`, {
      config: { presence: { key: clientId } },
    });
    channelRef.current = channel;

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{ name?: string }>();
        const list = Object.values(state)
          .flat()
          .map((m) => m.name || "Guest");
        setMembers(list);
      })
      .on("presence", { event: "join" }, ({ key }) => {
        if (key === clientId) return;
        const p = playerRef.current;
        const id = currentVideoRef.current;
        if (!p || !id) return;
        send("load", {
          videoId: id,
          time: p.getCurrentTime(),
          playing: p.getPlayerState() === 1,
        });
      })
      .on("broadcast", { event: "load" }, ({ payload }) => {
        if (!payload || typeof payload.videoId !== "string") return;
        leaderRef.current = false;
        flashSyncing();
        loadVideo(
          payload.videoId,
          typeof payload.time === "number" ? payload.time : 0,
          payload.playing !== false
        );
        if (payload.by) showToast(`${payload.by} loaded a video`);
      })
      .on("broadcast", { event: "sync" }, ({ payload }) => applySync(payload))
      .on("broadcast", { event: "reaction" }, ({ payload }) => {
        if (payload && typeof payload.emoji === "string") addFloater(payload.emoji);
      })
      .subscribe(async (state) => {
        if (state === "SUBSCRIBED") {
          setStatus("connected");
          await channel.track({ name: nameRef.current, joinedAt: Date.now() });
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
      creatingRef.current = false;
      pendingRef.current = null;
    };
  }, [entered, code, loadVideo, applySync, addFloater, flashSyncing, showToast, send]);

  // Watches for seeks and sends a time check every few seconds
  useEffect(() => {
    if (!entered) return;
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      const now = Date.now();
      const t = p.getCurrentTime();
      const state = p.getPlayerState();
      const elapsed = (now - lastTickRef.current) / 1000;
      const expected = lastTimeRef.current + (state === 1 ? elapsed : 0);
      const remote = now < ignoreUntilRef.current;

      if (
        !remote &&
        lastTickRef.current > 0 &&
        (state === 1 || state === 2) &&
        Math.abs(t - expected) > 1.5
      ) {
        leaderRef.current = true;
        send("sync", { action: "seek", time: t, by: nameRef.current });
      }

      if (!remote && leaderRef.current && state === 1 && now - lastBeatRef.current > 4000) {
        lastBeatRef.current = now;
        send("sync", { action: "tick", time: t });
      }

      lastTimeRef.current = t;
      lastTickRef.current = now;
    }, 500);
    return () => clearInterval(id);
  }, [entered, send]);

  function enterRoom() {
    const finalName = name.trim() || "Guest";
    nameRef.current = finalName;
    try {
      localStorage.setItem("duoscrolls-name", finalName);
    } catch {
      // ignore
    }
    setEntered(true);
  }

  function submitLink() {
    if (!isHost) return;
    const id = extractVideoId(link);
    if (!id) {
      setLinkError("That doesn't look like a YouTube link.");
      return;
    }
    setLinkError("");
    setLink("");
    leaderRef.current = true;
    loadVideo(id, 0, true);
    send("load", { videoId: id, time: 0, playing: true, by: nameRef.current });
    showToast("You loaded a video");
  }

  function sendReaction(emoji: string) {
    addFloater(emoji);
    send("reaction", { emoji, by: nameRef.current });
  }

  async function copyInvite() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!entered) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf6f3] px-5 text-[#1f1b1a]">
        <div className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-xl shadow-stone-200/60">
          <p className="text-sm font-medium italic text-[#c4766e]">Duoscrolls</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">You&apos;re in room</h1>
          <p className="mt-2 font-mono text-3xl tracking-[0.3em]">{code}</p>
          {isHost && <p className="mt-2 text-xs font-medium text-[#c4766e]">You are the host</p>}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") enterRoom();
            }}
            maxLength={20}
            placeholder="Your name"
            className="mt-6 w-full rounded-xl border border-stone-300 px-4 py-3 text-center outline-none focus:border-[#c4766e]"
          />
          <button
            onClick={enterRoom}
            className="mt-3 w-full rounded-full bg-[#c4766e] px-5 py-3 font-semibold text-white hover:bg-[#a85f58]"
          >
            Enter room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf6f3] text-[#1f1b1a]">
      <style>{`
        @keyframes floatUp {
          0% { transform: translateY(0) scale(0.8); opacity: 0; }
          15% { opacity: 1; }
          100% { transform: translateY(-240px) scale(1.4); opacity: 0; }
        }
      `}</style>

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

      <main className="mx-auto max-w-5xl px-5 py-6">
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-600">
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

          <span className="flex flex-wrap items-center gap-1.5">
            {members.map((m, i) => (
              <span key={`${m}-${i}`} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium shadow-sm">
                {m}
              </span>
            ))}
          </span>

          {hasVideo && (
            <span
              className={`ml-auto rounded-full px-3 py-0.5 text-xs font-medium ${
                syncing ? "bg-amber-100 text-amber-700" : "bg-[#e3efe7] text-[#4f7a5c]"
              }`}
            >
              {syncing ? "Syncing..." : "In sync"}
            </span>
          )}
        </div>

        {isHost ? (
          <>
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
          </>
        ) : (
          <p className="mb-4 text-sm text-stone-500">
            Only the room host picks the video. You can still play, pause and skip.
          </p>
        )}

        <div className="relative aspect-video overflow-hidden rounded-2xl bg-black shadow-xl shadow-stone-300/50">
          <div ref={containerRef} className="absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full" />

          {!hasVideo && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-white text-stone-500">
              <p className="font-medium text-stone-700">Nothing playing yet</p>
              <p className="text-sm">
                {isHost ? "Paste a YouTube link above to start" : "Waiting for the host to pick a video"}
              </p>
            </div>
          )}

          {toast && (
            <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-black/70 px-4 py-1.5 text-sm text-white backdrop-blur">
              {toast}
            </div>
          )}

          {floaters.map((f) => (
            <span
              key={f.id}
              className="pointer-events-none absolute bottom-6 text-4xl"
              style={{ left: `${f.left}%`, animation: "floatUp 2.4s ease-out forwards" }}
            >
              {f.emoji}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          {REACTIONS.map((e) => (
            <button
              key={e}
              onClick={() => sendReaction(e)}
              className="rounded-full border border-stone-200 bg-white px-4 py-2 text-xl shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:scale-95"
            >
              {e}
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}

export default function RoomPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#faf6f3]" />}>
      <RoomInner />
    </Suspense>
  );
}