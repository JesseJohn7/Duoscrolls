import type { Status } from "@/hooks/useRoomChannel";

export function SyncBadge({ syncing }: { syncing: boolean }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        syncing
          ? "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
          : "bg-[#e3efe7] text-[#4f7a5c] dark:bg-[#7fa38a]/15 dark:text-[#9cc3a7]"
      }`}
    >
      {syncing ? "Syncing..." : "In sync"}
    </span>
  );
}

export function ChangeVideoButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex h-9 touch-manipulation items-center gap-1.5 rounded-full border border-[#c4766e]/50 bg-[#c4766e]/10 px-4 text-xs font-semibold text-[#b5605a] transition hover:bg-[#c4766e]/20 active:scale-95 dark:text-[#e3a199]"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-3.5 w-3.5 fill-none stroke-current"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" />
      </svg>
      Change video
    </button>
  );
}

export function ConnectionStatus({ status }: { status: Status }) {
  const color =
    status === "connected" ? "bg-[#7fa38a]" : status === "error" ? "bg-red-500" : "bg-amber-400";
  const label =
    status === "connected" ? "Connected" : status === "error" ? "Connection error" : "Connecting...";
  return (
    <span className="flex items-center gap-2">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {label}
    </span>
  );
}