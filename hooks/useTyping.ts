"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoomEvent, SendFn } from "./useRoomChannel";

export function useTyping({
  send,
  nameRef,
}: {
  send: SendFn;
  nameRef: { current: string };
}) {
  const [typers, setTypers] = useState<string[]>([]);
  const expireTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSentRef = useRef(0);

  const removeTyper = useCallback((who: string) => {
    const t = expireTimers.current.get(who);
    if (t) clearTimeout(t);
    expireTimers.current.delete(who);
    setTypers((list) => (list.includes(who) ? list.filter((n) => n !== who) : list));
  }, []);

  const addTyper = useCallback(
    (who: string) => {
      setTypers((list) => (list.includes(who) ? list : [...list, who]));
      const old = expireTimers.current.get(who);
      if (old) clearTimeout(old);
      expireTimers.current.set(who, setTimeout(() => removeTyper(who), 4000));
    },
    [removeTyper]
  );

  // Call on every keystroke
  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastSentRef.current > 2000) {
      lastSentRef.current = now;
      send("typing", { by: nameRef.current, typing: true });
    }
    if (stopTimer.current) clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => {
      stopTimer.current = null;
      lastSentRef.current = 0;
      send("typing", { by: nameRef.current, typing: false });
    }, 2500);
  }, [send, nameRef]);

  // Call after sending a message or clearing the box
  const stopTyping = useCallback(() => {
    if (stopTimer.current) {
      clearTimeout(stopTimer.current);
      stopTimer.current = null;
    }
    if (lastSentRef.current !== 0) {
      lastSentRef.current = 0;
      send("typing", { by: nameRef.current, typing: false });
    }
  }, [send, nameRef]);

  const handleEvent = useCallback(
    (e: RoomEvent) => {
      if (e.type === "leave") {
        removeTyper(e.name);
        return;
      }
      if (e.type !== "broadcast") return;
      const by = typeof e.payload.by === "string" ? e.payload.by.slice(0, 20) : "Someone";
      if (by === nameRef.current) return; // NEW: ignore my own events
      if (e.event === "typing") {
        if (e.payload.typing === true) addTyper(by);
        else removeTyper(by);
      } else if (e.event === "chat") {
        removeTyper(by);
      }
    },
    [addTyper, removeTyper, nameRef]
  );

  useEffect(() => {
    const timers = expireTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
      if (stopTimer.current) clearTimeout(stopTimer.current);
    };
  }, []);

  return { typers, notifyTyping, stopTyping, handleEvent };
}