"use client";

import { useEffect, useRef, useState } from "react";
import type { IncomingFile } from "@/hooks/usePlayerSync";
import { formatBytes } from "@/lib/format";
import { videoKey, loadVideo, saveVideo, clearVideo } from "@/lib/videoStore";

type Picked = { name: string; size: number };

export default function FilePrompt({
  incoming,
  onPick,
}: {
  incoming: IncomingFile;
  onPick: (file: File) => string | null;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [saved, setSaved] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);

  // Look for a saved copy, but only OFFER it. Never use it automatically.
  useEffect(() => {
    let cancelled = false;
    loadVideo(videoKey(incoming.name, incoming.size))
      .then((file) => {
        if (!cancelled && file) setSaved(file);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [incoming.name, incoming.size]);

  function accept(file: File, fromSaved = false) {
    const err = onPick(file);
    if (err) {
      setError(err);
      setPicked({ name: file.name, size: file.size });
      if (fromSaved) {
        setSaved(null);
        void clearVideo();
      }
      return;
    }
    setError("");
    setPicked(null);
    if (!fromSaved) saveVideo(videoKey(file.name, file.size), file).catch(() => {});
  }

  const sizeMismatch = picked ? picked.size !== incoming.size : false;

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

      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) accept(f);
          e.target.value = "";
        }}
      />

      {saved ? (
        <div className="flex w-full flex-col items-center gap-2 rounded-2xl border border-stone-300 p-3 sm:p-4 dark:border-stone-700">
          <p className="text-sm font-medium">We found this video saved on your device</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">Use it?</p>
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => accept(saved, true)}
              className="h-11 w-full touch-manipulation rounded-full bg-[#c4766e] px-6 font-semibold text-white transition hover:bg-[#a85f58] active:scale-95 sm:w-auto"
            >
              Use saved video
            </button>
            <button
              type="button"
              onClick={() => {
                setSaved(null);
                inputRef.current?.click();
              }}
              className="h-11 w-full touch-manipulation rounded-full border border-stone-300 px-6 font-medium transition active:scale-95 sm:w-auto dark:border-stone-600"
            >
              Choose another
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-xs text-stone-500 sm:text-sm dark:text-stone-400">
            Do you want to choose the video now? Pick the same file from your device.
            Nothing is uploaded.
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="h-12 w-full touch-manipulation rounded-full bg-[#c4766e] px-7 font-semibold text-white transition hover:bg-[#a85f58] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c4766e] active:scale-95 sm:w-auto sm:min-w-44"
          >
            {picked ? "Try another file" : "Choose file"}
          </button>
        </>
      )}

      {error && (
        <div
          role="alert"
          className="w-full rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-left text-sm"
        >
          <p className="font-semibold text-red-600 dark:text-red-400">
            {sizeMismatch ? "That's not the same file" : "Couldn't use that file"}
          </p>
          <p className="mt-1 text-red-600/90 dark:text-red-300">{error}</p>
          {picked && (
            <dl className="mt-2 space-y-1 text-xs text-stone-600 [overflow-wrap:anywhere] dark:text-stone-300">
              <div>
                <dt className="inline font-medium">You picked: </dt>
                <dd className="inline">
                  {picked.name} · {formatBytes(picked.size)}
                </dd>
              </div>
              <div>
                <dt className="inline font-medium">Needed: </dt>
                <dd className="inline">
                  {incoming.name} · {formatBytes(incoming.size)}
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}
    </div>
  );
}