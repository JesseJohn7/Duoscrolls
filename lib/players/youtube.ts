import type { AdapterEvents, PlayerAdapter, PlayState } from "./types";

type YTPlayer = {
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  destroy: () => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (el: HTMLElement, opts: object) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadApi(): Promise<void> {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve();
      return;
    }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (previous) previous();
      resolve();
    };
    if (!document.getElementById("youtube-iframe-api")) {
      const script = document.createElement("script");
      script.id = "youtube-iframe-api";
      script.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(script);
    }
  });
}

export function parseYouTubeLink(input: string): string | null {
  const text = input.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  try {
    const url = new URL(text);
    const host = url.hostname.replace("www.", "").replace("m.", "");
    if (host === "youtu.be") {
      const id = url.pathname.slice(1).split("/")[0];
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "music.youtube.com") {
      const v = url.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const parts = url.pathname.split("/").filter(Boolean);
      if (["shorts", "embed", "live"].includes(parts[0]) && /^[\w-]{11}$/.test(parts[1] || "")) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

function toState(code: number): PlayState {
  if (code === 1) return "playing";
  if (code === 2) return "paused";
  if (code === -1 || code === 5) return "idle";
  return "other";
}

function errorMessage(code: number): string {
  if (code === 2) return "That YouTube link isn't valid.";
  if (code === 100) return "This video is private or has been removed.";
  if (code === 101 || code === 150) {
    return "The owner doesn't allow this video to play outside YouTube. Try a different video.";
  }
  return "YouTube couldn't play this video. Try again or pick another one.";
}

export async function createYouTubeAdapter(
  container: HTMLElement,
  events: AdapterEvents
): Promise<PlayerAdapter | null> {
  await loadApi();
  const yt = window.YT;
  if (!yt) return null;

  return new Promise<PlayerAdapter>((resolve) => {
    const el = document.createElement("div");
    container.appendChild(el);

    new yt.Player(el, {
      width: "100%",
      height: "100%",
      playerVars: { playsinline: 1, rel: 0 },
      events: {
        onReady: (e: { target: YTPlayer }) => {
          const p = e.target;
          const adapter: PlayerAdapter = {
            load(ref, startSeconds, autoplay) {
              if (autoplay) p.loadVideoById({ videoId: ref, startSeconds });
              else p.cueVideoById({ videoId: ref, startSeconds });
            },
            play: () => p.playVideo(),
            pause: () => p.pauseVideo(),
            seekTo: (seconds) => p.seekTo(seconds, true),
            getCurrentTime: () => p.getCurrentTime(),
            getState: () => toState(p.getPlayerState()),
            destroy: () => {
              try {
                p.destroy();
              } catch {
                // ignore
              }
            },
          };
          resolve(adapter);
        },
        onStateChange: (e: { data: number }) => events.onStateChange(toState(e.data)),
        onError: (e: { data: number }) => events.onError?.(errorMessage(e.data)),
      },
    });
  });
}