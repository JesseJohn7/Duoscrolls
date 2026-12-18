"use client";

import ChatBox from "./ChatBox";
import type { ChatMessage } from "@/hooks/useRoomChat";

export default function ChatSheet({
  open,
  unread,
  messages,
  typers, // NEW
  onSend,
  onTyping, // NEW
  onStopTyping, // NEW
  onOpen,
  onClose,
}: {
  open: boolean;
  unread: number;
  messages: ChatMessage[];
  typers: string[]; // NEW
  onSend: (text: string) => boolean;
  onTyping: () => void; // NEW
  onStopTyping: () => void; // NEW
  onOpen: () => void;
  onClose: () => void;
}) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[75dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-stone-200 bg-white shadow-2xl sm:max-w-md dark:border-white/10 dark:bg-[#1f1b1a]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-5 py-3 dark:border-white/10">
              <h2 className="text-base font-semibold">Chat</h2>
              <button
                onClick={onClose}
                aria-label="Close chat"
                className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-full transition hover:bg-stone-100 active:scale-90 dark:hover:bg-white/10"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 fill-none stroke-current"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ChatBox
              messages={messages}
              typers={typers} // NEW
              onSend={onSend}
              onTyping={onTyping} // NEW
              onStopTyping={onStopTyping} // NEW
              className="min-h-0 flex-1"
            />
          </div>
        </div>
      )}

      {!open && (
        <button
          onClick={onOpen}
          aria-label="Open chat"
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 flex h-12 touch-manipulation items-center gap-2 rounded-full bg-[#c4766e] px-5 font-semibold text-white shadow-lg shadow-[#c4766e]/30 transition hover:bg-[#a85f58] active:scale-95 lg:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 fill-none stroke-current"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          Chat
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-[#a85f58] shadow">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      )}
    </>
  );
}