"use client";

import { useRef, useState } from "react";
import type { IncomingFile } from "@/hooks/usePlayerSync";
import { formatBytes } from "@/lib/format";

export default function FilePrompt({
  incoming,
  onPick,
}: {
  incoming: IncomingFile;
  onPick: (file: File) => string | null;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState("");

  function handle(file: File | undefined) {
    if (!file) return;
    setError(onPick(file) ?? "");
  }

  return (
    <div className="flex max-w-sm flex-col items-center gap-3 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-900/5 text-stone-600 dark:bg-white/10 dark:text-stone-200">
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6 fill-none stroke-current"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5" />
        </svg>
      </div>
      <p className="text-base font-medium sm:text-lg">
        {incoming.by} wants to watch a video from their device
      </p>
      <p className="text-sm [overflow-wrap:anywhere] text-stone-500 dark:text-stone-400">
        {incoming.name} · {formatBytes(incoming.size)}
      </p>
      <p className="text-xs text-stone-500 dark:text-stone-400">
        Pick the same file from your device. Nothing is uploaded.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button
        onClick={() => inputRef.current?.click()}
        className="h-11 touch-manipulation rounded-full bg-[#c4766e] px-7 font-semibold text-white transition hover:bg-[#a85f58] active:scale-95"
      >
        Choose file
      </button>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}