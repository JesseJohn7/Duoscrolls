"use client";

import { useState } from "react";

export type QueueItem = { uid: string; videoId: string; by: string };

export default function Queue({
  items,
  onAdd,
  onPlay,
  onRemove,
}: {
  items: QueueItem[];
  onAdd: (link: string) => boolean;
  onPlay: (item: QueueItem) => void;
  onRemove: (uid: string) => void;
}) {
  const [link, setLink] = useState("");

  function add() {
    if (onAdd(link)) setLink("");
  }

  const small = "h-9 shrink-0 touch-manipulation rounded-full px-3 text-xs font-semibold active:scale-95";

  return (
    <section className="mx-4 rounded-2xl border border-stone-200 bg-white p-4 sm:mx-0 dark:border-white/10 dark:bg-white/5">
      <h2 className="text-sm font-semibold">Up next ({items.length})</h2>
      <div className="mt-3 flex gap-2">
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
          inputMode="url"
          placeholder="Add a YouTube link to the queue"
          className="h-11 min-w-0 flex-1 rounded-full border border-stone-300 bg-transparent px-4 text-base outline-none focus:border-[#c4766e] dark:border-white/10"
        />
        <button onClick={add} className="h-11 shrink-0 rounded-full bg-[#c4766e] px-5 font-semibold text-white active:scale-95">
          Add
        </button>
      </div>

      {items.length > 0 && (
        <ol className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.uid} className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`} alt="Video thumbnail" className="h-12 w-20 shrink-0 rounded-lg object-cover" />
              <span className="min-w-0 flex-1 truncate text-sm">Added by {item.by}</span>
              <button onClick={() => onPlay(item)} className={`${small} bg-[#c4766e]/10 text-[#b5605a] dark:text-[#e3a199]`}>
                Play now
              </button>
              <button onClick={() => onRemove(item.uid)} className={`${small} text-stone-500`}>
                Remove
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}