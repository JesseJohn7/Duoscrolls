"use client";

import { useEffect, useState } from "react";
import {
  getInstallEvent,
  isIos,
  isStandalone,
  promptInstall,
  subscribeInstall,
} from "@/lib/pwa-install";

export default function InstallApp() {
  const [canInstall, setCanInstall] = useState(false);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [showIos, setShowIos] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    setIos(isIos());
    const update = () => setCanInstall(!!getInstallEvent());
    update();
    return subscribeInstall(update);
  }, []);

  if (installed || (!canInstall && !ios)) return null;

  async function handleClick() {
    if (getInstallEvent()) {
      await promptInstall();
      return;
    }
    if (ios) setShowIos(true);
  }

  return (
    <>
      <button
        onClick={handleClick}
        aria-label="Install app"
        className="flex h-9 shrink-0 touch-manipulation items-center gap-2 rounded-full border border-stone-300 px-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 active:scale-95 sm:px-4 dark:border-white/15 dark:text-stone-200 dark:hover:bg-white/10"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 fill-none stroke-current"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
        <span className="hidden sm:inline">Install app</span>
      </button>

      {showIos && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowIos(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 text-[#1f1b1a] shadow-2xl dark:border-white/10 dark:bg-[#1f1b1a] dark:text-stone-100"
          >
            <h2 className="text-xl font-bold tracking-tight">Install Duoscrolls</h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              Add it to your home screen in three taps.
            </p>

            <ol className="mt-5 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c4766e]/15 text-xs font-bold text-[#b5605a] dark:text-[#e3a199]">
                  1
                </span>
                <span className="leading-relaxed">
                  Tap the <strong>Share</strong> button
                  <svg
                    viewBox="0 0 24 24"
                    className="mx-1 inline h-4 w-4 -translate-y-0.5 fill-none stroke-current"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
                  </svg>
                  in your browser&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c4766e]/15 text-xs font-bold text-[#b5605a] dark:text-[#e3a199]">
                  2
                </span>
                <span className="leading-relaxed">
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c4766e]/15 text-xs font-bold text-[#b5605a] dark:text-[#e3a199]">
                  3
                </span>
                <span className="leading-relaxed">
                  Tap <strong>Add</strong>. Duoscrolls now opens full screen like an app.
                </span>
              </li>
            </ol>

            <button
              onClick={() => setShowIos(false)}
              className="mt-6 h-12 w-full touch-manipulation rounded-full bg-[#c4766e] font-semibold text-white transition hover:bg-[#a85f58] active:scale-95"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}