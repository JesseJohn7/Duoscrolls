"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import ChatSheet from "@/components/room/ChatSheet";
import EnterGate from "@/components/room/EnterGate";
import type { GateStatus } from "@/components/room/EnterGate";
import LeaveDialog from "@/components/room/LeaveDialog";
import PasteBox from "@/components/room/PasteBox";
import SidePanel from "@/components/room/SidePanel";
import VideoStage from "@/components/room/VideoStage";
import { ChangeVideoButton, ConnectionStatus, SyncBadge } from "@/components/room/VideoControls";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import { usePlayerSync } from "@/hooks/usePlayerSync";
import { REACTIONS, useReactions } from "@/hooks/useReactions";
import { useRoomChannel } from "@/hooks/useRoomChannel";
import type { RoomEvent } from "@/hooks/useRoomChannel";
import { useRoomCheck } from "@/hooks/useRoomCheck";
import { useRoomChat } from "@/hooks/useRoomChat";
import { useToast } from "@/hooks/useToast";
import { useTyping } from "@/hooks/useTyping"; // NEW

const ROOM_EVENTS = [
  "load",
  "stop",
  "sync",
  "request-sync",
  "file-ready",
  "reaction",
  "chat",
  "typing", // NEW
];

function RoomInner() {
  const router = useRouter();
  const params = useParams<{ code: string }>();
  const code = String(params.code).toUpperCase();

  const [entered, setEntered] = useState(false);
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [isCreator, setIsCreator] = useState<boolean | null>(null);

  const nameRef = useRef("Guest");
  const eventRef = useRef<(e: RoomEvent) => void>(() => {});

  const { toast, showToast } = useToast();
  const check = useRoomCheck({ code, enabled: !entered && isCreator === false });
  const room = useRoomChannel({ code, enabled: entered, nameRef, eventRef, events: ROOM_EVENTS });
  const player = usePlayerSync({ enabled: entered, send: room.send, nameRef, showToast });
  const chat = useRoomChat({
    code,
    connected: room.status === "connected",
    send: room.send,
    nameRef,
    showToast,
  });
  const typing = useTyping({ send: room.send, nameRef }); // NEW
  const reactions = useReactions({ send: room.send, nameRef });
  const leaveGuard = useLeaveGuard({
    enabled: entered,
    onBackAttempt: () => setConfirmLeave(true),
  });

  // Sends every room event to the feature that cares about it
  useEffect(() => {
    eventRef.current = (e) => {
      if (e.type === "join" && !e.isSelf && e.ready) showToast(`${e.name} joined the room`, 3000);
      if (e.type === "leave") showToast(`${e.name} left the room`, 3500);
      player.handleEvent(e);
      chat.handleEvent(e);
      typing.handleEvent(e); // NEW
      reactions.handleEvent(e);
    };
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("duoscrolls-name");
      if (saved) setName(saved);
    } catch {
      // ignore
    }
  }, []);

  // The person who created this room skips the "does it exist" check
  useEffect(() => {
    try {
      setIsCreator(sessionStorage.getItem(`duoscrolls-created-${code}`) === "1");
    } catch {
      setIsCreator(false);
    }
  }, [code]);

  const gateStatus: GateStatus =
    isCreator === null
      ? "checking"
      : isCreator
      ? "ready"
      : check.result === "occupied"
      ? "ready"
      : check.result === "empty"
      ? "empty"
      : check.result === "error"
      ? "error"
      : "checking";

  function enterRoom() {
    if (gateStatus !== "ready") return;
    const finalName = name.trim() || "Guest";
    nameRef.current = finalName;
    try {
      localStorage.setItem("duoscrolls-name", finalName);
    } catch {
      // ignore
    }
    setEntered(true);
  }

  async function leaveRoom() {
    leaveGuard.allowLeave();
    setConfirmLeave(false);
    typing.stopTyping(); // NEW
    chat.clear();
    await room.leave();
    router.push("/app");
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast("Couldn't copy. Copy the address bar instead.", 3000);
    }
  }

  if (!entered) {
    return (
      <EnterGate
        code={code}
        name={name}
        status={gateStatus}
        onNameChange={setName}
        onEnter={enterRoom}
        onRecheck={check.recheck}
        onBack={() => router.push("/app")}
      />
    );
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-[#faf6f3] text-[#1f1b1a] dark:bg-[#14110f] dark:text-stone-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(196,118,110,0.14),transparent)]" />

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-[4.5rem] z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-full border border-white/10 bg-black/85 px-5 py-2 text-center text-sm text-white shadow-lg backdrop-blur">
          {toast}
        </div>
      )}

      <LeaveDialog
        open={confirmLeave}
        onStay={() => setConfirmLeave(false)}
        onLeave={leaveRoom}
      />

      <ChatSheet
        open={chat.chatOpen}
        unread={chat.unread}
        messages={chat.messages}
        typers={typing.typers} // NEW
        onSend={chat.sendChat}
        onTyping={typing.notifyTyping} // NEW
        onStopTyping={typing.stopTyping} // NEW
        onOpen={chat.openChat}
        onClose={chat.closeChat}
      />

      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-[#faf6f3]/80 backdrop-blur-md dark:border-white/10 dark:bg-[#14110f]/80">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-5">
          <span className="text-base font-bold tracking-tight sm:text-lg">Duoscrolls</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={copyInvite}
              className="flex h-9 touch-manipulation items-center gap-2 rounded-full border border-stone-300 bg-white px-3 transition hover:bg-stone-50 active:scale-95 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
            >
              {copied ? (
                <span className="text-sm font-medium text-[#4f7a5c] dark:text-[#9cc3a7]">Copied!</span>
              ) : (
                <>
                  <span className="font-mono text-sm tracking-[0.2em]">{code}</span>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 fill-none stroke-stone-500 dark:stroke-stone-300"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="9" y="9" width="11" height="11" rx="2" />
                    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
                  </svg>
                </>
              )}
            </button>
            <button
              onClick={() => setConfirmLeave(true)}
              aria-label="Leave room"
              className="flex h-9 touch-manipulation items-center justify-center gap-2 rounded-full border border-[#c4766e]/50 px-3 text-sm font-medium text-[#b5605a] transition hover:bg-[#c4766e]/10 active:scale-95 dark:text-[#e3a199]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-none stroke-current"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
              <span className="hidden sm:inline">Leave</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-4 pb-24 sm:px-5 sm:pt-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6 lg:pb-8">
        <div className="min-w-0 space-y-4">
          {/* Compact status row for phones and tablets */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-4 text-sm text-stone-500 sm:px-0 sm:pt-0 lg:hidden dark:text-stone-400">
            <ConnectionStatus status={room.status} />
            <span className="flex flex-wrap items-center gap-1.5">
              {room.members.map((m, i) => (
                <span
                  key={`${m}-${i}`}
                  className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-200"
                >
                  {m}
                </span>
              ))}
            </span>
            <span className="ml-auto flex items-center gap-2">
              {player.hasVideo && <SyncBadge syncing={player.syncing} />}
              {player.hasVideo && <ChangeVideoButton onClick={player.stopVideo} />}
            </span>
          </div>

          {!player.hasVideo && (
            <PasteBox onSubmitLink={player.submitLink} onSubmitFile={player.submitFile} />
          )}

          <VideoStage
            containerRef={player.containerRef}
            hasVideo={player.hasVideo}
            choosing={player.choosing}
            floaters={reactions.floaters}
            incoming={player.incoming}
            needsTap={player.needsTap}
            onPickFile={player.acceptFile}
            onTap={player.resume}
          />

          <div className="grid grid-cols-5 gap-2 px-4 sm:px-0">
            {REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => reactions.sendReaction(emoji)}
                className="h-12 touch-manipulation rounded-2xl border border-stone-200 bg-white text-2xl transition hover:bg-stone-50 active:scale-90 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <SidePanel
          members={room.members}
          status={room.status}
          hasVideo={player.hasVideo}
          syncing={player.syncing}
          onChangeVideo={player.stopVideo}
          messages={chat.messages}
          typers={typing.typers} // NEW
          onSend={chat.sendChat}
          onTyping={typing.notifyTyping} // NEW
          onStopTyping={typing.stopTyping} // NEW
        />
      </main>
    </div>
  );
}

export default function RoomPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#faf6f3] dark:bg-[#14110f]" />}>
      <RoomInner />
    </Suspense>
  );
}