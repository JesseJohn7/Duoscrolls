export function TypingDots() {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-current"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

export default function TypingIndicator({ names }: { names: string[] }) {
  if (names.length === 0) return null;

  const label =
    names.length === 1
      ? `${names[0]} is typing`
      : names.length === 2
      ? `${names[0]} and ${names[1]} are typing`
      : "Several people are typing";

  return (
    <div className="flex items-center gap-2 px-1 pt-1 text-xs text-stone-500 dark:text-stone-400">
      <span className="rounded-2xl rounded-bl-md bg-stone-100 px-3 py-2 text-stone-500 dark:bg-white/10 dark:text-stone-300">
        <TypingDots />
      </span>
      <span>{label}</span>
    </div>
  );
}