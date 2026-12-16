"use client";

import { useEffect } from "react";
import { startInstallCapture } from "@/lib/pwa-install";

export default function PwaRegister() {
  useEffect(() => {
    startInstallCapture();

    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // ignore
    });
  }, []);

  return null;
}