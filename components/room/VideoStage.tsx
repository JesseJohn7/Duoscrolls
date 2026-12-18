"use client";

import type { RefObject } from "react";
import type { Floater } from "@/hooks/useReactions";
import type { IncomingFile } from "@/hooks/usePlayerSync";
import FilePrompt from "./FilePrompt";

export default function VideoStage({
  containerRef,
  hasVideo,
  choosing,
  floaters,
  incoming,
  needsTap,
  onPickFile,
  onTap,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  hasVideo: boolean;
  choosing: string | null;
  floaters: Floater[];
  incoming: IncomingFile | null;
  needsTap: boolean;
  onPickFile: (file: File) => string | null;
  onTap: () => void;
}) {
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black shadow-2xl shadow-stone-400/30 sm:rounded-2xl sm:ring-1 sm:ring-black/5 dark:shadow-black/40 dark:sm:ring-white/10">
      <style>{`
        @keyframes floatUp {
          0% { transform: translateY(0) scale(0.8); opacity: 0; }
          15% { opacity: 1; }
          100% { transform: translateY(-240px) scale(1.4); opacity: 0; }
        }
      `}</style>

      <div ref={containerRef} className="absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full" />

      {!hasVideo && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-white to-stone-100 px-6 text-center dark:from-[#2a2220] dark:to-[#14110f]">
          {incoming ? (
            <FilePrompt incoming={incoming} onPick={onPickFile} />
          ) : (
            <>
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-900/5 text-stone-600 dark:bg-white/10 dark:text-stone-200">
                <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
              <p className="text-base font-medium sm:text-lg">
                {choosing ? `${choosing} is picking a new video` : "Nothing playing yet"}
              </p>
              <p className="text-sm text-stone-500 dark:text-stone-400">
                {choosing ? "You can pick one too." : "Paste a YouTube link or choose a file above"}
              </p>
            </>
          )}
        </div>
      )}

      {hasVideo && needsTap && (
        <button
          onClick={onTap}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/60 text-white backdrop-blur-[2px]"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#c4766e] shadow-lg">
            <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="text-base font-semibold">Tap to join the video</span>
          <span className="px-6 text-xs text-white/70">
            Your browser needs one tap before it can play
          </span>
        </button>
      )}

      {floaters.map((f) => (
        <span
          key={f.id}
          className="pointer-events-none absolute bottom-6 text-3xl sm:text-4xl"
          style={{ left: `${f.left}%`, animation: "floatUp 2.4s ease-out forwards" }}
        >
          {f.emoji}
        </span>
      ))}
    </div>
  );
}