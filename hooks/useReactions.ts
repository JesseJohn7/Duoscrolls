"use client";

import { useCallback, useRef, useState } from "react";
import type { RoomEvent, SendFn } from "./useRoomChannel";

export const REACTIONS = ["❤️", "😂", "😮", "🔥", "👏"];

export type Floater = { id: number; emoji: string; left: number };

export function useReactions({
  send,
  nameRef,
}: {
  send: SendFn;
  nameRef: { current: string };
}) {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const idRef = useRef(0);

  const add = useCallback((emoji: string) => {
    const id = ++idRef.current;
    const left = 8 + Math.random() * 84;
    setFloaters((f) => [...f, { id, emoji, left }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 2400);
  }, []);

  const sendReaction = useCallback(
    (emoji: string) => {
      add(emoji);
      send("reaction", { emoji, by: nameRef.current });
    },
    [add, send, nameRef]
  );

  const handleEvent = useCallback(
    (e: RoomEvent) => {
      if (e.type === "broadcast" && e.event === "reaction" && typeof e.payload.emoji === "string") {
        add(e.payload.emoji);
      }
    },
    [add]
  );

  return { floaters, sendReaction, handleEvent };
}