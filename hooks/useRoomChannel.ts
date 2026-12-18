"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Payload = Record<string, any>;

export type RoomEvent =
  | { type: "broadcast"; event: string; payload: Payload }
  | { type: "join"; name: string; isSelf: boolean; ready: boolean }
  | { type: "leave"; name: string };

export type SendFn = (event: string, payload: object) => void;
export type Status = "connecting" | "connected" | "error";

export function useRoomChannel({
  code,
  enabled,
  nameRef,
  eventRef,
  events,
}: {
  code: string;
  enabled: boolean;
  nameRef: { current: string };
  eventRef: { current: (e: RoomEvent) => void };
  events: readonly string[];
}) {
  const [status, setStatus] = useState<Status>("connecting");
  const [members, setMembers] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0); // NEW: bump this to reconnect
  const channelRef = useRef<RealtimeChannel | null>(null);
  const readyRef = useRef(false);
  const clientIdRef = useRef<string | null>(null); // NEW: same id across reconnects
  const failCountRef = useRef(0); // NEW
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null); // NEW

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    if (!clientIdRef.current) clientIdRef.current = crypto.randomUUID();
    const clientId = clientIdRef.current;

    setStatus("connecting");

    const channel = supabase.channel(`room:${code}`, {
      config: { presence: { key: clientId } },
    });
    channelRef.current = channel;

    // NEW: try again after 1s, 2s, 4s ... up to 10s
    const scheduleRetry = () => {
      if (cancelled || retryTimerRef.current) return;
      const delay = Math.min(1000 * 2 ** failCountRef.current, 10000);
      failCountRef.current += 1;
      retryTimerRef.current = setTimeout(() => {
        retryTimerRef.current = null;
        if (!cancelled) setAttempt((n) => n + 1);
      }, delay);
    };

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{ name?: string }>();
        setMembers(
          Object.values(state)
            .flat()
            .map((m) => m.name || "Guest")
        );
      })
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        eventRef.current({
          type: "join",
          name: newPresences?.[0]?.name || "Someone",
          isSelf: key === clientId,
          ready: readyRef.current,
        });
      })
      .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
        if (key === clientId) return;
        eventRef.current({
          type: "leave",
          name: leftPresences?.[0]?.name || "Your partner",
        });
      });

    events.forEach((event) => {
      channel.on("broadcast", { event }, ({ payload }) => {
        eventRef.current({ type: "broadcast", event, payload: payload ?? {} });
      });
    });

    channel.subscribe(async (state) => {
      if (cancelled) return;
      if (state === "SUBSCRIBED") {
        failCountRef.current = 0;
        setStatus("connected");
        await channel.track({ name: nameRef.current, joinedAt: Date.now() });
        setTimeout(() => {
          readyRef.current = true;
        }, 1500);
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT" || state === "CLOSED") {
        // NEW: only show "error" after several failed tries while the tab is visible
        const showError = failCountRef.current >= 3 && !document.hidden;
        setStatus(showError ? "error" : "connecting");
        scheduleRetry();
      }
    });

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [enabled, code, nameRef, eventRef, events, attempt]);

  // NEW: when the tab comes back or the internet returns, reconnect right away
  useEffect(() => {
    if (!enabled) return;

    function reconnectIfNeeded() {
      if (document.hidden) return;
      const state = String(channelRef.current?.state ?? "");
      if (state !== "joined") {
        failCountRef.current = 0;
        if (retryTimerRef.current) {
          clearTimeout(retryTimerRef.current);
          retryTimerRef.current = null;
        }
        setAttempt((n) => n + 1);
      }
    }

    document.addEventListener("visibilitychange", reconnectIfNeeded);
    window.addEventListener("online", reconnectIfNeeded);
    return () => {
      document.removeEventListener("visibilitychange", reconnectIfNeeded);
      window.removeEventListener("online", reconnectIfNeeded);
    };
  }, [enabled]);

  const send = useCallback<SendFn>((event, payload) => {
    channelRef.current?.send({ type: "broadcast", event, payload });
  }, []);

  const leave = useCallback(async () => {
    try {
      await channelRef.current?.untrack();
    } catch {
      // ignore
    }
  }, []);

  return { status, members, send, leave };
}