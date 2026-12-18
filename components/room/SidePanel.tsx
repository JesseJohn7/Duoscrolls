"use client";

import ChatBox from "./ChatBox";
import { ChangeVideoButton, ConnectionStatus, SyncBadge } from "./VideoControls";
import type { ChatMessage } from "@/hooks/useRoomChat";
import type { Status } from "@/hooks/useRoomChannel";

export default function SidePanel({
  members,
  status,
  hasVideo,
  syncing,
  onChangeVideo,
  messages,
  typers, // NEW
  onSend,
  onTyping, // NEW
  onStopTyping, // NEW
}: {
  members: string[];
  status: Status;
  hasVideo: boolean;
  syncing: boolean;
  onChangeVideo: () => void;
  messages: ChatMessage[];
  typers: string[]; // NEW
  onSend: (text: string) => boolean;
  onTyping: () => void; // NEW
  onStopTyping: () => void; // NEW
}) {
  return (
    <aside className="hidden space-y-4 lg:sticky lg:top-20 lg:block lg:self-start">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-white/10 dark:bg-white/5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">In this room</h2>
          {hasVideo && <SyncBadge syncing={syncing} />}
        </div>
        <div className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          <ConnectionStatus status={status} />
        </div>
        <ul className="mt-4 space-y-3">
          {members.map((m, i) => (
            <li key={`${m}-${i}`} className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c4766e]/15 text-sm font-semibold text-[#b5605a] dark:bg-[#c4766e]/20 dark:text-[#e3a199]">
                {m.charAt(0).toUpperCase()}
              </span>
              <span className="truncate text-sm">{m}</span>
            </li>
          ))}
        </ul>
        {hasVideo && (
          <div className="mt-5">
            <ChangeVideoButton onClick={onChangeVideo} />
          </div>
        )}
      </div>

      <div className="flex h-[24rem] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white dark:border-white/10 dark:bg-white/5">
        <div className="shrink-0 border-b border-stone-200 px-5 py-3 text-sm font-semibold dark:border-white/10">
          Chat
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
    </aside>
  );
}