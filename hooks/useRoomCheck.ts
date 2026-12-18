"use client";

import { useCallback, useEffect, useState } from "react";
import { createProbeClient } from "@/lib/supabase-probe";

export type RoomCheck = "idle" | "checking" | "occupied" | "empty" | "error";

export function useRoomCheck({ code, enabled }: { code: string; enabled: boolean }) {
  const [result, setResult] = useState<RoomCheck>("idle");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let closed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    setResult("checking");

    const client = createProbeClient();
    const channel = client.channel(`room:${code}`);

    const close = () => {
      if (closed) return;
      closed = true;
      void client.removeAllChannels();
      client.realtime.disconnect();
    };

    const finish = (next: RoomCheck) => {
      close();
      if (!cancelled) setResult(next);
    };

    channel
      .on("presence", { event: "sync" }, () => {})
      .subscribe((state) => {
        if (state === "SUBSCRIBED") {
          timer = setTimeout(() => {
            const count = Object.keys(channel.presenceState()).length;
            finish(count > 0 ? "occupied" : "empty");
          }, 1800);
        } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          finish("error");
        }
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      close();
    };
  }, [enabled, code, attempt]);

  const recheck = useCallback(() => setAttempt((a) => a + 1), []);

  return { result, recheck };
}