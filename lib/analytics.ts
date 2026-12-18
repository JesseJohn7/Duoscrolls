"use client";

import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

// Anonymous usage stats. No names, chat messages or video links are recorded.
function deviceId(): string {
  try {
    const id = localStorage.getItem("duoscrolls:device") || crypto.randomUUID();
    localStorage.setItem("duoscrolls:device", id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

function track(event: "created" | "join" | "paired" | "watch", room: string) {
  // Skip local development so your own testing on localhost isn't counted
  if (location.hostname === "localhost") return;
  supabase
    .from("analytics_events")
    .insert({ event, room, device_id: deviceId() })
    .then(({ error }) => {
      if (error) console.warn("Analytics:", error.message);
    });
}

// Call when someone creates a new room
export function trackRoomCreated(room: string) {
  track("created", room);
}

export function useRoomAnalytics(room: string, entered: boolean, people: number, isPlaying: () => boolean) {
  const playing = useRef(isPlaying);
  const paired = useRef(false);

  useEffect(() => {
    playing.current = isPlaying;
  });

  useEffect(() => {
    if (!entered) return;
    track("join", room);
    // One "watch" row = 30 seconds of video playing on one device
    const timer = setInterval(() => {
      if (playing.current()) track("watch", room);
    }, 30_000);
    return () => clearInterval(timer);
  }, [entered, room]);

  useEffect(() => {
    if (!entered || people < 2 || paired.current) return;
    paired.current = true;
    track("paired", room);
  }, [entered, people, room]);
}