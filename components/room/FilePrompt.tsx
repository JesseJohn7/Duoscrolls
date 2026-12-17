"use client";

import { useEffect, useRef, useState } from "react";
import type { IncomingFile } from "@/hooks/usePlayerSync";
import { formatBytes } from "@/lib/format";
import { videoKey, loadVideo, saveVideo, clearVideo } from "@/lib/videoStore";

export default function FilePrompt({
  incoming,
  onPick,
}: {
  incoming: IncomingFile;
  onPick: (file: File) => string | null;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const onPickRef = useRef(onPick);
  const [error, setError] = useState("");
  const [restoring, setRestoring] = useState(true);

  useEffect(() => {
    onPickRef.current = onPick;
  });

  // Restore the saved video if this exact file was picked before
  useEffect(() => {
    let cancelled = false;

    // never leave the button disabled if storage hangs
    const timer = setTimeout(() => {
      if (!cancelled) setRestoring(false);
    }, 3000);

    loadVideo(videoKey(incoming.name, incoming.size))
      .then((file) => {
        if (cancelled || !file) return;
        const err = onPickRef.current(file);
        if (err) {
          setError(err);
          void clearVideo();
        }
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(timer);
        if (!cancelled) setRestoring(false);
      });

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [incoming.name, incoming.size]);

  function handle(file: File | undefined) {
    if (!file) return;
    const err = onPick(file);
    setError(err ?? "");
    if (!err) {
      saveVideo(videoKey(file.name, file.size), file).catch(() => {});
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 px-4 py-6 text-center sm:max-w-md sm:gap-4 sm:px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-900/5 text-stone-600 sm:h-16 sm:w-16 dark:bg-white/10 dark:text-stone-200">
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6 fill-none stroke-current sm:h-7 sm:w-7"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5" />
        </svg>
      </div>

      <p className="text-base font-medium [overflow-wrap:anywhere] sm:text-lg">
        {incoming.by} wants to watch a video from their device
      </p>

      <p className="w-full rounded-lg bg-stone-900/5 px-3 py-2 text-sm [overflow-wrap:anywhere] text-stone-600 dark:bg-white/10 dark:text-stone-300">
        {incoming.name} · {formatBytes(incoming.size)}
      </p>

      <p className="text-xs text-stone-500 sm:text-sm dark:text-stone-400">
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
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={restoring}
        className="h-12 w-full touch-manipulation rounded-full bg-[#c4766e] px-7 font-semibold text-white transition hover:bg-[#a85f58] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c4766e] active:scale-95 disabled:opacity-60 sm:w-auto sm:min-w-44"
      >
        {restoring ? "Checking…" : "Choose file"}
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}