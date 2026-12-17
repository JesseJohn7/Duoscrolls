"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoomEvent, SendFn } from "./useRoomChannel";

export type ChatMessage = { id: string; by: string; text: string; ts: number; mine: boolean };

export const MAX_CHAT = 200;
export const MAX_TEXT = 500;

export function useRoomChat({
  code,
  connected,
  send,
  nameRef,
  showToast,
}: {
  code: string;
  connected: boolean;
  send: SendFn;
  nameRef: { current: string };
  showToast: (text: string, ms?: number) => void;
}) {
  const chatKey = `duoscrolls-chat-${code}`;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const messagesRef = useRef<ChatMessage[]>([]);
  const chatOpenRef = useRef(false);
  const lastChatRef = useRef(0);

  // Brings your chat back after a refresh (kept only in this browser tab)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(chatKey);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      const clean = parsed
        .filter(
          (m): m is ChatMessage =>
            !!m &&
            typeof m.id === "string" &&
            typeof m.by === "string" &&
            typeof m.text === "string" &&
            typeof m.ts === "number" &&
            typeof m.mine === "boolean"
        )
        .slice(-MAX_CHAT);
      messagesRef.current = clean;
      setMessages(clean);
    } catch {
      // ignore
    }
  }, [chatKey]);

  const pushMessage = useCallback(
    (m: ChatMessage): boolean => {
      if (messagesRef.current.some((x) => x.id === m.id)) return false;
      const next = [...messagesRef.current, m].slice(-MAX_CHAT);
      messagesRef.current = next;
      setMessages(next);
      try {
        sessionStorage.setItem(chatKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return true;
    },
    [chatKey]
  );

  const sendChat = useCallback(
    (text: string): boolean => {
      if (!connected) {
        showToast("Not connected yet", 2000);
        return false;
      }
      const now = Date.now();
      if (now - lastChatRef.current < 300) return false;
      const clean = text.trim().slice(0, MAX_TEXT);
      if (!clean) return false;
      lastChatRef.current = now;
      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        by: nameRef.current,
        text: clean,
        ts: now,
        mine: true,
      };
      pushMessage(msg);
      send("chat", { id: msg.id, by: msg.by, text: msg.text, ts: msg.ts });
      return true;
    },
    [connected, send, nameRef, pushMessage, showToast]
  );

  const handleEvent = useCallback(
    (e: RoomEvent) => {
      if (e.type !== "broadcast" || e.event !== "chat") return;
      const p = e.payload;
      if (typeof p.id !== "string" || typeof p.text !== "string") return;
      const text = p.text.slice(0, MAX_TEXT);
      if (!text.trim()) return;
      const added = pushMessage({
        id: p.id.slice(0, 64),
        by: typeof p.by === "string" ? p.by.slice(0, 20) : "Guest",
        text,
        ts: typeof p.ts === "number" ? p.ts : Date.now(),
        mine: false,
      });
      if (added && !chatOpenRef.current) setUnread((u) => u + 1);
    },
    [pushMessage]
  );

  const openChat = useCallback(() => {
    chatOpenRef.current = true;
    setChatOpen(true);
    setUnread(0);
  }, []);

  const closeChat = useCallback(() => {
    chatOpenRef.current = false;
    setChatOpen(false);
  }, []);

  const clear = useCallback(() => {
    messagesRef.current = [];
    setMessages([]);
    try {
      sessionStorage.removeItem(chatKey);
    } catch {
      // ignore
    }
  }, [chatKey]);

  return { messages, sendChat, handleEvent, chatOpen, unread, openChat, closeChat, clear };
}