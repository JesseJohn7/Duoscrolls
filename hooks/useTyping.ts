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
  // Names shown in the UI, e.g. ["Sam"] or ["Guest", "Guest"]
  const [typers, setTypers] = useState<string[]>([]);

  // Who is typing, tracked by a unique id per browser tab (so same names still work)
  const typerNames = useRef<Map<string, string>>(new Map()); // id -> name
  const expireTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSentRef = useRef(0);
  const myIdRef = useRef<string | null>(null);

  // Created lazily, only in the browser
  const getMyId = useCallback(() => {
    if (!myIdRef.current) myIdRef.current = crypto.randomUUID();
    return myIdRef.current;
  }, []);

  const syncList = useCallback(() => {
    setTypers(Array.from(typerNames.current.values()));
  }, []);

  const removeById = useCallback(
    (id: string) => {
      const t = expireTimers.current.get(id);
      if (t) clearTimeout(t);
      expireTimers.current.delete(id);
      if (typerNames.current.delete(id)) syncList();
    },
    [syncList]
  );

  // Used when we only know a name (a chat message arrived, or someone left)
  const removeByName = useCallback(
    (name: string) => {
      for (const [id, n] of typerNames.current) {
        if (n === name) {
          removeById(id);
          return;
        }
      }
    },
    [removeById]
  );

  const addTyper = useCallback(
    (id: string, name: string) => {
      typerNames.current.set(id, name);
      syncList();
      const old = expireTimers.current.get(id);
      if (old) clearTimeout(old);
      // Safety net: if we never hear "stopped", hide after 4 seconds
      expireTimers.current.set(
        id,
        setTimeout(() => removeById(id), 4000)
      );
    },
    [removeById, syncList]
  );

  // Call on every keystroke
  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastSentRef.current > 2000) {
      lastSentRef.current = now;
      send("typing", { by: nameRef.current, cid: getMyId(), typing: true });
    }
    if (stopTimer.current) clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => {
      stopTimer.current = null;
      lastSentRef.current = 0;
      send("typing", { by: nameRef.current, cid: getMyId(), typing: false });
    }, 2500);
  }, [send, nameRef, getMyId]);

  // Call after sending a message or clearing the box
  const stopTyping = useCallback(() => {
    if (stopTimer.current) {
      clearTimeout(stopTimer.current);
      stopTimer.current = null;
    }
    if (lastSentRef.current !== 0) {
      lastSentRef.current = 0;
      send("typing", { by: nameRef.current, cid: getMyId(), typing: false });
    }
  }, [send, nameRef, getMyId]);

  const handleEvent = useCallback(
    (e: RoomEvent) => {
      if (e.type === "leave") {
        removeByName(e.name);
        return;
      }
      if (e.type !== "broadcast") return;

      const by =
        typeof e.payload.by === "string" && e.payload.by.trim()
          ? e.payload.by.slice(0, 20)
          : "Someone";

      if (e.event === "typing") {
        const cid =
          typeof e.payload.cid === "string" ? e.payload.cid.slice(0, 64) : `name:${by}`;
        if (cid === myIdRef.current) return; // ignore my own echo, if any
        if (e.payload.typing === true) addTyper(cid, by);
        else removeById(cid);
      } else if (e.event === "chat") {
        // They sent their message, so they are no longer typing
        removeByName(by);
      }
    },
    [addTyper, removeById, removeByName]
  );

  useEffect(() => {
    const timers = expireTimers.current;
    const names = typerNames.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
      names.clear();
      if (stopTimer.current) clearTimeout(stopTimer.current);
    };
  }, []);

  return { typers, notifyTyping, stopTyping, handleEvent };
}