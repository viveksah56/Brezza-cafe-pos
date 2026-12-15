import { cn } from "@/lib/utils";

interface LoadingStateProps {
  label?: string;
  rows?: number;
  className?: string;
}

export function LoadingState({
  label = "Loading data…",
  rows = 4,
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "space-y-3 rounded-xl border border-border bg-card p-6",
        className,
      )}
    >
      <div className="h-4 w-40 animate-pulse rounded bg-muted" />
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="h-10 w-full animate-pulse rounded-lg bg-muted/70"
          />
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
