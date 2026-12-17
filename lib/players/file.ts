import type { AdapterEvents, PlayerAdapter } from "./types";

export async function createFileAdapter(
  container: HTMLElement,
  events: AdapterEvents
): Promise<PlayerAdapter | null> {
  const video = document.createElement("video");
  video.controls = true;
  video.playsInline = true;
  video.preload = "auto";
  video.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;background:#000;object-fit:contain;";
  container.appendChild(video);

  const onPlay = () => events.onStateChange("playing");
  const onPause = () => events.onStateChange("paused");
  const onError = () =>
    events.onError?.("This file can't be played in the browser. Try an .mp4 (H.264) file.");

  video.addEventListener("play", onPlay);
  video.addEventListener("pause", onPause);
  video.addEventListener("error", onError);

  return {
    load(ref, startSeconds, autoplay) {
      const onMeta = () => {
        if (startSeconds > 0) video.currentTime = startSeconds;
        if (autoplay) void video.play().catch(() => undefined);
      };
      video.addEventListener("loadedmetadata", onMeta, { once: true });
      video.src = ref;
    },
    play: () => {
      void video.play().catch(() => undefined);
    },
    pause: () => video.pause(),
    seekTo: (seconds) => {
      video.currentTime = seconds;
    },
    getCurrentTime: () => video.currentTime,
    getState: () => (video.paused || video.ended ? "paused" : "playing"),
    destroy: () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("error", onError);
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.remove();
    },
  };
}