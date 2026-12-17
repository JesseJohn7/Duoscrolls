"use client";

export default function LeaveDialog({
  open,
  onStay,
  onLeave,
}: {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-2xl dark:border-white/10 dark:bg-[#1f1b1a]">
        <h2 className="text-xl font-bold tracking-tight">Leave this room?</h2>
        <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
          The other person will be told that you left, and your chat will be cleared.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={onStay}
            className="h-12 flex-1 touch-manipulation rounded-full border border-stone-300 font-semibold transition hover:bg-stone-50 active:scale-95 dark:border-white/15 dark:hover:bg-white/5"
          >
            Stay
          </button>
          <button
            onClick={onLeave}
            className="h-12 flex-1 touch-manipulation rounded-full bg-[#c4766e] font-semibold text-white transition hover:bg-[#a85f58] active:scale-95"
          >
            Leave room
          </button>
        </div>
      </div>
    </div>
  );
}