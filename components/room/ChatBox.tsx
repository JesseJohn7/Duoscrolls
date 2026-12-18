"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_TEXT } from "@/hooks/useRoomChat";
import type { ChatMessage } from "@/hooks/useRoomChat";
import TypingIndicator from "./TypingIndicator";

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function ChatBox({
  messages,
  typers,
  onSend,
  onTyping,
  onStopTyping,
  className = "",
}: {
  messages: ChatMessage[];
  typers: string[];
  onSend: (text: string) => boolean;
  onTyping: () => void;
  onStopTyping: () => void;
  className?: string;
}) {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, typers.length]);

  function submit() {
    const t = text.trim();
    if (!t) return;
    if (onSend(t)) {
      setText("");
      onStopTyping();
    }
  }

  return (
    <div className={`flex flex-col ${className}`}>
      <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3">
        <p className="pb-1 text-center text-[11px] leading-relaxed text-stone-400 dark:text-stone-500">
          Only people in this room can see this chat. It is cleared when you leave.
        </p>

        {messages.length === 0 && (
          <p className="pt-6 text-center text-sm text-stone-400 dark:text-stone-500">
            No messages yet. Say hi 👋
          </p>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.mine ? "items-end" : "items-start"}`}>
            {!m.mine && (
              <span className="mb-0.5 px-1 text-[11px] font-medium text-stone-500 dark:text-stone-400">
                {m.by}
              </span>
            )}
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-snug [overflow-wrap:anywhere] ${
                m.mine
                  ? "rounded-br-md bg-[#c4766e] text-white"
                  : "rounded-bl-md bg-stone-100 text-[#1f1b1a] dark:bg-white/10 dark:text-stone-100"
              }`}
            >
              {m.text}
            </div>
            <span className="mt-0.5 px-1 text-[10px] text-stone-400 dark:text-stone-500">
              {formatTime(m.ts)}
            </span>
          </div>
        ))}

        <TypingIndicator names={typers} />
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-stone-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-white/10">
        <input
          value={text}
          onChange={(e) => {
            const value = e.target.value;
            setText(value);
            if (value.trim()) onTyping();
            else onStopTyping();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          maxLength={MAX_TEXT}
          enterKeyHint="send"
          autoComplete="off"
          placeholder="Message"
          className="h-11 min-w-0 flex-1 rounded-full border border-stone-300 bg-transparent px-4 text-base outline-none transition placeholder:text-stone-400 focus:border-[#c4766e] dark:border-white/15 dark:placeholder:text-stone-500"
        />
        <button
          onClick={submit}
          disabled={!text.trim()}
          aria-label="Send message"
          className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full bg-[#c4766e] text-white transition hover:bg-[#a85f58] active:scale-90 disabled:opacity-40"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 fill-none stroke-current"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
        </button>
      </div>
    </div>
  );
}