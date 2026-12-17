"use client";

import { useRef, useState } from "react";

export default function PasteBox({
  onSubmitLink,
  onSubmitFile,
}: {
  onSubmitLink: (input: string) => string | null;
  onSubmitFile: (file: File) => string | null;
}) {
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  function submitLink() {
    const err = onSubmitLink(link);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setLink("");
  }

  function pickFile(file: File | undefined) {
    if (!file) return;
    const err = onSubmitFile(file);
    setError(err ?? "");
  }

  return (
    <div className="px-4 sm:px-0">
      <div className="flex gap-2">
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitLink();
          }}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Paste a YouTube link"
          className="h-12 min-w-0 flex-1 rounded-full border border-stone-300 bg-white px-5 text-base outline-none transition placeholder:text-stone-400 focus:border-[#c4766e] dark:border-white/10 dark:bg-white/5 dark:placeholder:text-stone-500"
        />
        <button
          onClick={submitLink}
          className="h-12 shrink-0 touch-manipulation rounded-full bg-[#c4766e] px-6 font-semibold text-white transition hover:bg-[#a85f58] active:scale-95 sm:px-8"
        >
          Play
        </button>
      </div>

      <div className="mt-3 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
        <button
          onClick={() => fileRef.current?.click()}
          className="h-10 shrink-0 touch-manipulation rounded-full border border-stone-300 px-5 text-sm font-medium transition hover:bg-stone-50 active:scale-95 dark:border-white/15 dark:hover:bg-white/5"
        >
          Choose a video from your device
        </button>
        <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
          Both of you need the same file. Send it as a document so it stays identical. Nothing is
          uploaded.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            pickFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {error && <p className="mt-2 px-1 text-sm text-red-500">{error}</p>}
    </div>
  );
}