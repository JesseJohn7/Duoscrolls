"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

// Keeps the phone's top bar the same colour as the page, whichever theme is chosen
function syncBrowserBar(isDark: boolean) {
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.removeAttribute("media");
    meta.setAttribute("content", isDark ? "#14110f" : "#faf6f3");
  });
}

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    let isDark = false;
    try {
      const saved = localStorage.getItem("duoscrolls-theme");
      isDark = saved
        ? saved === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle("dark", isDark);
    syncBrowserBar(isDark);
    setDark(isDark);
  }, []);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = !dark;
    const root = document.documentElement;
    const apply = () => {
      root.classList.toggle("dark", next);
      syncBrowserBar(next);
      setDark(next);
      try {
        localStorage.setItem("duoscrolls-theme", next ? "dark" : "light");
      } catch {
        // ignore
      }
    };

    const doc = document as Document & { startViewTransition?: (update: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.add("theme-anim");
      apply();
      window.setTimeout(() => root.classList.remove("theme-anim"), 500);
      return;
    }

    // The new theme grows out of the button like a ripple
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc
      .startViewTransition(() => flushSync(apply))
      .ready.then(() =>
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 600, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
        )
      )
      .catch(() => {});
  }

  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-full border border-stone-300 text-stone-700 transition hover:bg-stone-100 active:scale-90 dark:border-white/15 dark:text-stone-200 dark:hover:bg-white/10"
    >
      <span className="relative block h-4 w-4">
        <svg
          viewBox="0 0 24 24"
          className={`absolute inset-0 h-4 w-4 fill-none stroke-current transition-all duration-500 ${
            dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
          }`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
        <svg
          viewBox="0 0 24 24"
          className={`absolute inset-0 h-4 w-4 fill-none stroke-current transition-all duration-500 ${
            dark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
          }`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      </span>
    </button>
  );
}