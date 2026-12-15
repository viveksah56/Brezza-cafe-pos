import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { normalizeAppError } from "@/lib/api/error-normalizer";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  error?: unknown;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title,
  error,
  onRetry,
  retryLabel = "Try again",
  className,
}: ErrorStateProps) {
  const normalized = normalizeAppError(error);
  const heading = title ?? normalized.title;
  const message = normalized.message;
  const showRetry = Boolean(onRetry) && normalized.isRetryable;

  return (
    <section
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/30 bg-destructive-soft/40 px-6 py-8 text-center",
        className,
      )}
    >
      <div className="flex size-11 items-center justify-center rounded-full bg-destructive-soft text-destructive-soft-foreground">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-title-md font-semibold text-foreground">{heading}</p>
        <p className="max-w-md text-body-sm text-muted-foreground">{message}</p>
        {normalized.requestId ? (
          <p className="text-xs text-muted-foreground/80">
            Ref: {normalized.requestId}
          </p>
        ) : null}
      </div>
      {showRetry ? (
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          className="min-h-10 gap-2"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {retryLabel}
        </Button>
      ) : null}
    </section>
  );
}
