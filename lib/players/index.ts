import type { CreateAdapter, PlayerKind, Source } from "./types";
import { createFileAdapter } from "./file";
import { createYouTubeAdapter, parseYouTubeLink } from "./youtube";

const creators: Record<PlayerKind, CreateAdapter> = {
  youtube: createYouTubeAdapter,
  file: createFileAdapter,
};

export function getCreator(kind: PlayerKind): CreateAdapter {
  return creators[kind];
}

export function isPlayerKind(value: unknown): value is PlayerKind {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(creators, value);
}

export function parseLink(input: string): Source | null {
  const youtube = parseYouTubeLink(input);
  if (youtube) return { kind: "youtube", id: youtube };
  return null;
}