"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getCreator, isPlayerKind, parseLink } from "@/lib/players";
import type { PlayerAdapter, PlayerKind, PlayState, Source } from "@/lib/players/types";
import { formatBytes } from "@/lib/format";
import type { Payload, RoomEvent, SendFn } from "./useRoomChannel";

export type IncomingFile = {
  by: string;
  name: string;
  size: number;
  time: number;
  playing: boolean;
};

// Buffering counts as playing, so a brief stall never pauses your partner
function wantsPlay(state: PlayState) {
  return state === "playing" || state === "other";
}

export function usePlayerSync({
  enabled,
  send,
  nameRef,
  showToast,
}: {
  enabled: boolean;
  send: SendFn;
  nameRef: { current: string };
  showToast: (text: string, ms?: number) => void;
}) {
  const [hasVideo, setHasVideo] = useState(false);
  const [choosing, setChoosing] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [incoming, setIncoming] = useState<IncomingFile | null>(null);
  const [needsTap, setNeedsTap] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const adapterRef = useRef<PlayerAdapter | null>(null);
  const adapterKindRef = useRef<PlayerKind | null>(null);
  const currentRef = useRef<Source | null>(null);
  const fileUrlRef = useRef<string | null>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const loadIdRef = useRef(0);
  const unmountedRef = useRef(false);
  const ignoreUntilRef = useRef(0);
  const leaderRef = useRef(false);
  const lastTimeRef = useRef(0);
  const lastTickRef = useRef(0);
  const lastBeatRef = useRef(0);
  const holdRef = useRef(false);
  const remoteRef = useRef(false);
  const wantPlayRef = useRef(false);
  const hiddenRef = useRef(false); // NEW: true while this tab is minimised / in background
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const guard = useCallback((ms: number) => {
    ignoreUntilRef.current = Date.now() + ms;
  }, []);

  // Stay quiet until we have heard the real time from the room
  const startHold = useCallback(() => {
    holdRef.current = true;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      holdRef.current = false;
    }, 6000);
  }, []);

  const flashSyncing = useCallback(() => {
    setSyncing(true);
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => setSyncing(false), 1200);
  }, []);

  const revokeFileUrl = useCallback(() => {
    if (fileUrlRef.current) {
      URL.revokeObjectURL(fileUrlRef.current);
      fileUrlRef.current = null;
    }
  }, []);

  // If the browser blocked autoplay, ask for one tap
  const checkBlocked = useCallback((loadId?: number) => {
    if (!wantPlayRef.current) return;
    if (loadId !== undefined && loadId !== loadIdRef.current) return;
    const a = adapterRef.current;
    if (!a) return;
    const s = a.getState();
    if (s === "idle" || s === "paused") setNeedsTap(true);
  }, []);

  const clearVideo = useCallback(() => {
    loadIdRef.current++;
    if (adapterRef.current) {
      adapterRef.current.destroy();
      adapterRef.current = null;
      adapterKindRef.current = null;
    }
    revokeFileUrl();
    currentRef.current = null;
    leaderRef.current = false;
    wantPlayRef.current = false;
    setNeedsTap(false);
    setHasVideo(false);
  }, [revokeFileUrl]);

  const handleStateChange = useCallback(
    (state: PlayState) => {
      if (state === "playing") setNeedsTap(false);
      // NEW: never tell the partner anything while leaving the page,
      // or while this tab is minimised (the browser pauses hidden videos by itself)
      if (unmountedRef.current) return;
      if (hiddenRef.current || (typeof document !== "undefined" && document.hidden)) return;
      const a = adapterRef.current;
      if (!a) return;
      if (Date.now() < ignoreUntilRef.current) return;
      if (holdRef.current) return;
      if (state === "playing" || state === "paused") {
        wantPlayRef.current = state === "playing";
        leaderRef.current = true;
        send("sync", {
          action: state === "playing" ? "play" : "pause",
          time: a.getCurrentTime(),
          by: nameRef.current,
        });
      }
    },
    [send, nameRef]
  );

  const ensureAdapter = useCallback(
    async (kind: PlayerKind): Promise<PlayerAdapter | null> => {
      const container = containerRef.current;
      if (!container) return null;
      if (adapterRef.current && adapterKindRef.current === kind) return adapterRef.current;

      if (adapterRef.current) {
        const oldKind = adapterKindRef.current;
        adapterRef.current.destroy();
        adapterRef.current = null;
        adapterKindRef.current = null;
        if (oldKind === "file") revokeFileUrl();
      }

      const adapter = await getCreator(kind)(container, {
        onStateChange: handleStateChange,
        onError: (message) => showToast(message, 5000),
      });
      if (!adapter) return null;
      if (unmountedRef.current) {
        adapter.destroy();
        return null;
      }
      adapterRef.current = adapter;
      adapterKindRef.current = kind;
      return adapter;
    },
    [handleStateChange, revokeFileUrl, showToast]
  );

  const enqueueLoad = useCallback(
    (
      kind: PlayerKind,
      ref: string,
      startSeconds: number,
      autoplay: boolean,
      opts: { remote: boolean; requestSync: boolean }
    ) => {
      const myId = ++loadIdRef.current;
      guard(2500);
      remoteRef.current = opts.remote;
      wantPlayRef.current = autoplay;
      setNeedsTap(false);
      setHasVideo(true);

      queueRef.current = queueRef.current
        .then(async () => {
          if (myId !== loadIdRef.current) return;
          const adapter = await ensureAdapter(kind);
          if (myId !== loadIdRef.current) return;
          if (!adapter) {
            setHasVideo(false);
            showToast("Couldn't load the player. Check your connection.", 3500);
            return;
          }
          guard(2500);
          adapter.load(ref, startSeconds, autoplay);

          if (opts.requestSync) {
            setTimeout(() => {
              if (myId === loadIdRef.current) send("request-sync", { by: nameRef.current });
            }, 1500);
          }
          if (autoplay) {
            setTimeout(() => checkBlocked(myId), 3500);
          }
        })
        .catch(() => {
          // ignore
        });
    },
    [ensureAdapter, guard, send, nameRef, showToast, checkBlocked]
  );

  const loadYoutube = useCallback(
    (id: string, startSeconds: number, autoplay: boolean, remote: boolean) => {
      currentRef.current = { kind: "youtube", id };
      enqueueLoad("youtube", id, startSeconds, autoplay, { remote, requestSync: remote });
    },
    [enqueueLoad]
  );

  const loadFile = useCallback(
    (file: File, startSeconds: number, autoplay: boolean, remote: boolean) => {
      revokeFileUrl();
      const url = URL.createObjectURL(file);
      fileUrlRef.current = url;
      currentRef.current = { kind: "file", id: String(file.size), name: file.name };
      enqueueLoad("file", url, startSeconds, autoplay, { remote, requestSync: false });
    },
    [enqueueLoad, revokeFileUrl]
  );

  const applySync = useCallback(
    (payload: Payload) => {
      const a = adapterRef.current;
      if (!a || !payload) return;
      holdRef.current = false;
      const time = typeof payload.time === "number" ? payload.time : 0;
      const drift = Math.abs(a.getCurrentTime() - time);
      const who = payload.by || "Your partner";
      const quiet = payload.silent === true;

      if (payload.action === "tick") {
        if (drift > 1.5) {
          guard(1200);
          flashSyncing();
          a.seekTo(time);
        }
        return;
      }

      leaderRef.current = false;
      guard(1200);
      flashSyncing();

      if (payload.action === "play") {
        wantPlayRef.current = true;
        if (drift > 1) a.seekTo(time);
        a.play();
        setTimeout(() => checkBlocked(), 2500);
        if (!quiet) showToast(`${who} pressed play`);
      } else if (payload.action === "pause") {
        wantPlayRef.current = false;
        setNeedsTap(false);
        a.pause();
        if (drift > 0.5) a.seekTo(time);
        if (!quiet) showToast(`${who} paused`);
      } else if (payload.action === "seek") {
        a.seekTo(time);
        showToast(
          `${who} skipped to ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`
        );
      }
    },
    [guard, flashSyncing, showToast, checkBlocked]
  );

  const handleEvent = useCallback(
    (e: RoomEvent) => {
      if (e.type === "join") {
        if (e.isSelf) return;
        const a = adapterRef.current;
        const cur = currentRef.current;
        if (!a || !cur) return;
        send("load", {
          kind: cur.kind,
          id: cur.id,
          name: cur.name,
          time: a.getCurrentTime(),
          playing: wantsPlay(a.getState()),
        });
        return;
      }

      if (e.type !== "broadcast") return;
      const { event, payload } = e;

      if (event === "load") {
        if (!isPlayerKind(payload.kind) || typeof payload.id !== "string") return;
        leaderRef.current = false;
        setChoosing(null);
        flashSyncing();
        const time = typeof payload.time === "number" ? payload.time : 0;
        const playing = payload.playing !== false;
        const by = typeof payload.by === "string" ? payload.by : "Your partner";

        // NEW: same video is already loaded here (for example after a reconnect).
        // Don't reload it from the start, just jump to where your partner is.
        const cur = currentRef.current;
        if (adapterRef.current && cur && cur.kind === payload.kind && cur.id === payload.id) {
          setIncoming(null);
          applySync({ action: playing ? "play" : "pause", time, silent: true });
          return;
        }

        if (payload.kind === "youtube") {
          setIncoming(null);
          startHold();
          loadYoutube(payload.id, time, playing, true);
          if (payload.by) showToast(`${payload.by} loaded a video`);
        } else {
          clearVideo();
          setIncoming({
            by,
            name: typeof payload.name === "string" ? payload.name : "a video file",
            size: Number(payload.id) || 0,
            time,
            playing,
          });
          showToast(`${by} wants to watch a file with you`, 3500);
        }
      } else if (event === "stop") {
        const who = payload.by || "Your partner";
        guard(2000);
        clearVideo();
        setIncoming(null);
        setChoosing(who);
        showToast(`${who} stopped the video to pick a new one`, 3500);
      } else if (event === "sync") {
        applySync(payload);
      } else if (event === "request-sync") {
        const a = adapterRef.current;
        if (!a || !currentRef.current) return;
        send("sync", {
          action: wantsPlay(a.getState()) ? "play" : "pause",
          time: a.getCurrentTime(),
          by: nameRef.current,
          silent: true,
        });
      } else if (event === "file-ready") {
        const a = adapterRef.current;
        const cur = currentRef.current;
        if (!a || cur?.kind !== "file") return;
        showToast(`${payload.by || "Your partner"} is ready`, 2500);
        send("sync", {
          action: wantsPlay(a.getState()) ? "play" : "pause",
          time: a.getCurrentTime(),
          by: nameRef.current,
          silent: true,
        });
      }
    },
    [send, nameRef, guard, flashSyncing, showToast, clearVideo, loadYoutube, applySync, startHold]
  );

  const submitLink = useCallback(
    (input: string): string | null => {
      const source = parseLink(input);
      if (!source) return "That doesn't look like a YouTube link.";
      setChoosing(null);
      setIncoming(null);
      leaderRef.current = true;
      loadYoutube(source.id, 0, true, false);
      send("load", {
        kind: source.kind,
        id: source.id,
        time: 0,
        playing: true,
        by: nameRef.current,
      });
      showToast("You loaded a video");
      return null;
    },
    [loadYoutube, send, nameRef, showToast]
  );

  const submitFile = useCallback(
    (file: File): string | null => {
      if (!file.type.startsWith("video/") && !/\.(mp4|m4v|webm|mov|mkv|ogv)$/i.test(file.name)) {
        return "That doesn't look like a video file.";
      }
      setChoosing(null);
      setIncoming(null);
      leaderRef.current = true;
      loadFile(file, 0, false, false);
      send("load", {
        kind: "file",
        id: String(file.size),
        name: file.name,
        time: 0,
        playing: false,
        by: nameRef.current,
      });
      showToast("Ready. Ask your partner to pick the same file.", 3500);
      return null;
    },
    [loadFile, send, nameRef, showToast]
  );

  const acceptFile = useCallback(
    (file: File): string | null => {
      if (!incoming) return "Nothing to match yet.";
      if (file.size !== incoming.size) {
        return `That file is different. ${incoming.by} is using "${incoming.name}" (${formatBytes(
          incoming.size
        )}) and yours is ${formatBytes(
          file.size
        )}. Ask them to send it as a document so it stays identical.`;
      }
      setIncoming(null);
      loadFile(file, incoming.time, incoming.playing, true);
      send("file-ready", { by: nameRef.current });
      return null;
    },
    [incoming, loadFile, send, nameRef]
  );

  const stopVideo = useCallback(() => {
    guard(2000);
    clearVideo();
    setChoosing(null);
    setIncoming(null);
    send("stop", { by: nameRef.current });
    showToast("Video stopped. Paste a new link.", 3000);
  }, [guard, clearVideo, send, nameRef, showToast]);

  // Called when the person taps "Tap to join the video"
  const resume = useCallback(() => {
    const a = adapterRef.current;
    setNeedsTap(false);
    if (!a) return;
    wantPlayRef.current = true;
    if (remoteRef.current) {
      guard(1500);
      startHold();
      a.play();
      send("request-sync", { by: nameRef.current });
    } else {
      a.play();
    }
  }, [guard, startHold, send, nameRef]);

  // NEW: minimise / switch tab / lock screen, then come back.
  // While away we say nothing. When back, we ask the room where everyone is
  // and jump straight to that spot, no matter how many minutes passed.
  useEffect(() => {
    if (!enabled) return;

    function onVisibility() {
      // Forget the old timing so we never mistake "time away" for a seek
      lastTickRef.current = 0;

      if (document.hidden) {
        hiddenRef.current = true;
        return;
      }

      hiddenRef.current = false;
      const a = adapterRef.current;
      if (!a || !currentRef.current) return;

      guard(1500);
      startHold();
      send("request-sync", { by: nameRef.current });
    }

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [enabled, send, nameRef, guard, startHold]);

  // Watches for seeks and sends a time check every few seconds
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      const a = adapterRef.current;
      if (!a) return;
      const now = Date.now();
      const t = a.getCurrentTime();
      const state = a.getState();
      const elapsed = (now - lastTickRef.current) / 1000;
      const expected = lastTimeRef.current + (state === "playing" ? elapsed : 0);
      // NEW: a hidden tab never counts as the person seeking
      const remote =
        now < ignoreUntilRef.current || holdRef.current || hiddenRef.current || document.hidden;

      if (
        !remote &&
        lastTickRef.current > 0 &&
        (state === "playing" || state === "paused") &&
        Math.abs(t - expected) > 1.5
      ) {
        leaderRef.current = true;
        send("sync", { action: "seek", time: t, by: nameRef.current });
      }

      if (!remote && leaderRef.current && state === "playing" && now - lastBeatRef.current > 4000) {
        lastBeatRef.current = now;
        send("sync", { action: "tick", time: t });
      }

      lastTimeRef.current = t;
      lastTickRef.current = now;
    }, 500);
    return () => clearInterval(id);
  }, [enabled, send, nameRef]);

  // Cleans up the player when leaving the room page
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      loadIdRef.current++;
      if (holdTimer.current) clearTimeout(holdTimer.current);
      if (syncTimer.current) clearTimeout(syncTimer.current);
      if (adapterRef.current) {
        adapterRef.current.destroy();
        adapterRef.current = null;
        adapterKindRef.current = null;
      }
      revokeFileUrl();
    };
  }, [revokeFileUrl]);

  return {
    containerRef,
    hasVideo,
    choosing,
    syncing,
    incoming,
    needsTap,
    submitLink,
    submitFile,
    acceptFile,
    stopVideo,
    resume,
    handleEvent,
  };
}