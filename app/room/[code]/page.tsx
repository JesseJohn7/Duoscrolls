"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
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
  const router = useRouter();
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
  const [choosing, setChoosing] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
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
  const leavingRef = useRef(false);
  const readyRef = useRef(false);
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

  const guard = useCallback((ms: number) => {
    ignoreUntilRef.current = Date.now() + ms;
  }, []);

  const send = useCallback((event: string, payload: object) => {
    channelRef.current?.send({ type: "broadcast", event, payload });
  }, []);

  const showToast = useCallback((text: string, ms = 2200) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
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

  const clearVideo = useCallback(() => {
    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    }
    currentVideoRef.current = null;
    pendingRef.current = null;
    leaderRef.current = false;
    setHasVideo(false);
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
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        if (key === clientId) return;
        if (readyRef.current) {
          const who = newPresences?.[0]?.name || "Someone";
          showToast(`${who} joined the room`, 3000);
        }
        const p = playerRef.current;
        const id = currentVideoRef.current;
        if (!p || !id) return;
        send("load", {
          videoId: id,
          time: p.getCurrentTime(),
          playing: p.getPlayerState() === 1,
        });
      })
      .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
        if (key === clientId) return;
        const who = leftPresences?.[0]?.name || "Your partner";
        showToast(`${who} left the room`, 3500);
      })
      .on("broadcast", { event: "load" }, ({ payload }) => {
        if (!payload || typeof payload.videoId !== "string") return;
        leaderRef.current = false;
        setChoosing(null);
        flashSyncing();
        loadVideo(
          payload.videoId,
          typeof payload.time === "number" ? payload.time : 0,
          payload.playing !== false
        );
        if (payload.by) showToast(`${payload.by} loaded a video`);
      })
      .on("broadcast", { event: "stop" }, ({ payload }) => {
        const who = payload?.by || "Your partner";
        guard(2000);
        clearVideo();
        setChoosing(who);
        showToast(`${who} stopped the video to pick a new one`, 3500);
      })
      .on("broadcast", { event: "sync" }, ({ payload }) => applySync(payload))
      .on("broadcast", { event: "reaction" }, ({ payload }) => {
        if (payload && typeof payload.emoji === "string") addFloater(payload.emoji);
      })
      .subscribe(async (state) => {
        if (state === "SUBSCRIBED") {
          setStatus("connected");
          await channel.track({ name: nameRef.current, joinedAt: Date.now() });
          setTimeout(() => {
            readyRef.current = true;
          }, 1500);
        } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus("error");
        }
      });

    return () => {
      readyRef.current = false;
      supabase.removeChannel(channel);
      channelRef.current = null;
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
      creatingRef.current = false;
      pendingRef.current = null;
    };
  }, [entered, code, loadVideo, applySync, addFloater, flashSyncing, showToast, send, clearVideo, guard]);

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

  // Stops the back button and tab close from silently leaving the room
  useEffect(() => {
    if (!entered) return;

    window.history.pushState(null, "", window.location.href);

    const onPop = () => {
      if (leavingRef.current) return;
      window.history.pushState(null, "", window.location.href);
      setConfirmLeave(true);
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (leavingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [entered]);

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
    const id = extractVideoId(link);
    if (!id) {
      setLinkError("That doesn't look like a YouTube link.");
      return;
    }
    setLinkError("");
    setLink("");
    setChoosing(null);
    leaderRef.current = true;
    loadVideo(id, 0, true);
    send("load", { videoId: id, time: 0, playing: true, by: nameRef.current });
    showToast("You loaded a video");
  }

  function stopVideo() {
    guard(2000);
    clearVideo();
    setChoosing(null);
    send("stop", { by: nameRef.current });
    showToast("You stopped the video. Paste a new link.", 3000);
  }

  async function leaveRoom() {
    leavingRef.current = true;
    setConfirmLeave(false);
    try {
      await channelRef.current?.untrack();
    } catch {
      // ignore
    }
    router.push("/app");
  }

  function sendReaction(emoji: string) {
    addFloater(emoji);
    send("reaction", { emoji, by: nameRef.current });
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast("Couldn't copy. Copy the address bar instead.", 3000);
    }
  }

  if (!entered) {
    return (
      <div className="relative isolate flex min-h-dvh items-center justify-center bg-[#14110f] px-4 py-10 text-stone-100">
        <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(196,118,110,0.18),transparent)]" />
        <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/5 p-7 text-center shadow-2xl backdrop-blur sm:p-9">
          <p className="text-sm font-medium italic text-[#d79a92]">Duoscrolls</p>
          <h1 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">You&apos;re in room</h1>
          <p className="mt-2 font-mono text-3xl tracking-[0.3em] sm:text-4xl">{code}</p>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") enterRoom();
            }}
            maxLength={20}
            placeholder="Your name"
            className="mt-7 h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-center text-base text-white outline-none transition placeholder:text-stone-500 focus:border-[#c4766e]"
          />
          <button
            onClick={enterRoom}
            className="mt-3 h-12 w-full touch-manipulation rounded-full bg-[#c4766e] px-5 font-semibold text-white transition hover:bg-[#d0857d] active:scale-[0.98]"
          >
            Enter room
          </button>
        </div>
      </div>
    );
  }

  const statusColor =
    status === "connected" ? "bg-[#7fa38a]" : status === "error" ? "bg-red-500" : "bg-amber-400";
  const statusLabel =
    status === "connected" ? "Connected" : status === "error" ? "Connection error" : "Connecting...";

  const syncBadge = hasVideo ? (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        syncing ? "bg-amber-400/15 text-amber-300" : "bg-[#7fa38a]/15 text-[#9cc3a7]"
      }`}
    >
      {syncing ? "Syncing..." : "In sync"}
    </span>
  ) : null;

  const controls = hasVideo ? (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm leading-relaxed text-stone-300">
        Want a different video? Stop this one first and the other person will be told.
      </p>
      <button
        onClick={stopVideo}
        className="h-11 shrink-0 touch-manipulation rounded-full border border-[#c4766e]/60 px-6 text-sm font-semibold text-[#e3a199] transition hover:bg-[#c4766e]/10 active:scale-95"
      >
        Stop video
      </button>
    </div>
  ) : (
    <div>
      <div className="flex gap-2">
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitLink();
          }}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Paste a YouTube link"
          className="h-12 min-w-0 flex-1 rounded-full border border-white/10 bg-white/5 px-5 text-base text-white outline-none transition placeholder:text-stone-500 focus:border-[#c4766e]"
        />
        <button
          onClick={submitLink}
          className="h-12 shrink-0 touch-manipulation rounded-full bg-[#c4766e] px-6 font-semibold text-white transition hover:bg-[#d0857d] active:scale-95 sm:px-8"
        >
          Play
        </button>
      </div>
      {linkError && <p className="mt-2 px-2 text-sm text-red-400">{linkError}</p>}
    </div>
  );

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-[#14110f] text-stone-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(196,118,110,0.16),transparent)]" />

      <style>{`
        @keyframes floatUp {
          0% { transform: translateY(0) scale(0.8); opacity: 0; }
          15% { opacity: 1; }
          100% { transform: translateY(-240px) scale(1.4); opacity: 0; }
        }
      `}</style>

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-[4.5rem] z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-full border border-white/10 bg-black/85 px-5 py-2 text-center text-sm text-white shadow-lg backdrop-blur">
          {toast}
        </div>
      )}

      {confirmLeave && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#1f1b1a] p-6 text-center shadow-2xl">
            <h2 className="text-xl font-bold tracking-tight">Leave this room?</h2>
            <p className="mt-2 text-sm text-stone-400">The other person will be told that you left.</p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setConfirmLeave(false)}
                className="h-12 flex-1 touch-manipulation rounded-full border border-white/15 font-semibold transition hover:bg-white/5 active:scale-95"
              >
                Stay
              </button>
              <button
                onClick={leaveRoom}
                className="h-12 flex-1 touch-manipulation rounded-full bg-[#c4766e] font-semibold text-white transition hover:bg-[#d0857d] active:scale-95"
              >
                Leave room
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#14110f]/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-5">
          <span className="text-base font-bold tracking-tight sm:text-lg">Duoscrolls</span>
          <div className="flex items-center gap-2">
            <button
              onClick={copyInvite}
              className="flex h-9 touch-manipulation items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 transition hover:bg-white/10 active:scale-95"
            >
              {copied ? (
                <span className="text-sm font-medium text-[#9cc3a7]">Copied!</span>
              ) : (
                <>
                  <span className="font-mono text-sm tracking-[0.2em]">{code}</span>
                  <span className="hidden text-xs text-stone-400 sm:inline">Copy link</span>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 fill-none stroke-stone-300"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="9" y="9" width="11" height="11" rx="2" />
                    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
                  </svg>
                </>
              )}
            </button>
            <button
              onClick={() => setConfirmLeave(true)}
              className="h-9 touch-manipulation rounded-full border border-[#c4766e]/60 px-4 text-sm font-medium text-[#e3a199] transition hover:bg-[#c4766e]/10 active:scale-95"
            >
              <span className="sm:hidden">Leave</span>
              <span className="hidden sm:inline">Leave room</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-4 pb-8 sm:px-5 sm:pt-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
        <div className="min-w-0 space-y-4">
          {/* Compact status row for phones and tablets */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-4 text-sm text-stone-400 sm:px-0 sm:pt-0 lg:hidden">
            <span className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${statusColor}`} />
              {statusLabel}
            </span>
            <span className="flex flex-wrap items-center gap-1.5">
              {members.map((m, i) => (
                <span
                  key={`${m}-${i}`}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-stone-200"
                >
                  {m}
                </span>
              ))}
            </span>
            <span className="ml-auto">{syncBadge}</span>
          </div>

          <div className="px-4 sm:px-0">{controls}</div>

          <div className="relative aspect-video w-full overflow-hidden bg-black shadow-2xl shadow-black/40 sm:rounded-2xl sm:ring-1 sm:ring-white/10">
            <div ref={containerRef} className="absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full" />

            {!hasVideo && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#2a2220] to-[#14110f] px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-stone-200">
                  <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
                <p className="text-base font-medium text-stone-100 sm:text-lg">
                  {choosing ? `${choosing} is picking a new video` : "Nothing playing yet"}
                </p>
                <p className="text-sm text-stone-400">
                  {choosing ? "You can paste a link above too." : "Paste a YouTube link above to start"}
                </p>
              </div>
            )}

            {floaters.map((f) => (
              <span
                key={f.id}
                className="pointer-events-none absolute bottom-6 text-3xl sm:text-4xl"
                style={{ left: `${f.left}%`, animation: "floatUp 2.4s ease-out forwards" }}
              >
                {f.emoji}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-5 gap-2 px-4 sm:px-0">
            {REACTIONS.map((e) => (
              <button
                key={e}
                onClick={() => sendReaction(e)}
                className="h-12 touch-manipulation rounded-2xl border border-white/10 bg-white/5 text-2xl transition hover:bg-white/10 active:scale-90"
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        {/* Side panel for laptops and desktops */}
        <aside className="hidden space-y-4 lg:block">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-200">In this room</h2>
              {syncBadge}
            </div>
            <p className="mt-1 flex items-center gap-2 text-xs text-stone-400">
              <span className={`h-2 w-2 rounded-full ${statusColor}`} />
              {statusLabel}
            </p>
            <ul className="mt-4 space-y-3">
              {members.map((m, i) => (
                <li key={`${m}-${i}`} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c4766e]/20 text-sm font-semibold text-[#e3a199]">
                    {m.charAt(0).toUpperCase()}
                  </span>
                  <span className="truncate text-sm">{m}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm leading-relaxed text-stone-400">
            Either of you can play, pause or skip, and it follows on both screens. Send a reaction
            anytime.
          </div>
        </aside>
      </main>
    </div>
  );
}

export default function RoomPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#14110f]" />}>
      <RoomInner />
    </Suspense>
  );
}