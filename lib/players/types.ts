export type PlayerKind = "youtube" | "file";

export type Source = { kind: PlayerKind; id: string; name?: string };

export type PlayState = "playing" | "paused" | "idle" | "other";

export interface PlayerAdapter {
  /** ref is a YouTube video id, or a local object URL for files */
  load(ref: string, startSeconds: number, autoplay: boolean): void;
  play(): void;
  pause(): void;
  seekTo(seconds: number): void;
  getCurrentTime(): number;
  getState(): PlayState;
  destroy(): void;
}

export interface AdapterEvents {
  onStateChange: (state: PlayState) => void;
  onError?: (message: string) => void;
}

export type CreateAdapter = (
  container: HTMLElement,
  events: AdapterEvents
) => Promise<PlayerAdapter | null>;