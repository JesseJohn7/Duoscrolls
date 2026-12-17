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
  const channelRef = useRef<RealtimeChannel | null>(null);
  const readyRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    const clientId = crypto.randomUUID();
    const channel = supabase.channel(`room:${code}`, {
      config: { presence: { key: clientId } },
    });
    channelRef.current = channel;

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
    };
  }, [enabled, code, nameRef, eventRef, events]);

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