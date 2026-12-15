import {
  CloudOff,
  Loader2,
  Lock,
  LogIn,
  RefreshCw,
  SearchX,
  ShieldAlert,
  Sparkles,
  Wifi,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LoadingSpinner({
  label = "Loading…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2 text-xs text-muted-foreground", className)}
    >
      <Loader2 className="size-4 animate-spin text-primary-ink" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PageSkeleton({ cards = 4, rows = 5 }: { cards?: number; rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading page" className="space-y-6">
      <div className="space-y-2 border-b border-border/60 pb-5">
        <div className="h-5 w-28 animate-pulse rounded-full bg-muted" />
        <div className="h-8 w-64 animate-pulse rounded-lg bg-muted" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-muted/70" />
      </div>
      <CardSkeleton count={cards} />
      <TableSkeleton rows={rows} />
      <span className="sr-only">Loading page content…</span>
    </div>
  );
}

export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="size-9 animate-pulse rounded-xl bg-muted/80" />
          </div>
          <div className="h-7 w-32 animate-pulse rounded-md bg-muted" />
          <div className="h-3.5 w-40 animate-pulse rounded bg-muted/60" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading table records"
      className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs"
    >
      <div className="flex gap-4 border-b border-border/70 bg-muted/35 px-4 py-3">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-4 flex-1 animate-pulse rounded bg-muted" />
        ))}
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex items-center gap-4 px-4 py-3.5">
            {Array.from({ length: cols }).map((__, c) => (
              <div key={c} className="h-4 flex-1 animate-pulse rounded bg-muted/60" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

interface LoadingButtonProps extends ComponentProps<typeof Button> {
  isLoading?: boolean;
  loadingText?: string;
}

/** Dimension-stable button with spinner and aria-busy to prevent duplicate submissions. */
export function LoadingButton({
  isLoading = false,
  loadingText,
  disabled,
  children,
  className,
  ...props
}: LoadingButtonProps) {
  return (
    <Button
      {...props}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={cn("min-h-10 gap-2", className)}
    >
      {isLoading ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </Button>
  );
}

export function RetryButton({
  onRetry,
  isRetrying = false,
  label = "Try again",
}: {
  onRetry: () => void;
  isRetrying?: boolean;
  label?: string;
}) {
  return (
    <LoadingButton
      type="button"
      variant="outline"
      isLoading={isRetrying}
      loadingText="Retrying…"
      onClick={onRetry}
    >
      <RefreshCw className="size-4" aria-hidden="true" />
      {label}
    </LoadingButton>
  );
}

export function NoResultsState({
  query,
  onClear,
}: {
  query?: string;
  onClear?: () => void;
}) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center"
    >
      <div className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <SearchX className="size-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-title-md font-semibold text-foreground">
          {query ? `No results for "${query}"` : "No matching records"}
        </p>
        <p className="max-w-sm text-body-sm text-muted-foreground">
          Try adjusting your search keywords or clearing active filters.
        </p>
      </div>
      {onClear ? (
        <Button type="button" variant="outline" onClick={onClear} className="min-h-10">
          Clear search &amp; filters
        </Button>
      ) : null}
    </div>
  );
}

export function PermissionDenied({
  title = "Access restricted",
  description = "Your current role does not have permission to view or modify this resource.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-6 py-10 text-center shadow-xs"
    >
      <div className="flex size-12 items-center justify-center rounded-2xl bg-warning-soft text-warning-soft-foreground">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h2 className="text-title-lg font-semibold text-foreground">{title}</h2>
        <p className="max-w-md text-body-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </section>
  );
}

export function SessionExpired({
  onSignIn,
}: {
  onSignIn: () => void;
}) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-6 py-10 text-center shadow-xs"
    >
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink">
        <Lock className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h2 className="text-title-lg font-semibold text-foreground">Session expired</h2>
        <p className="max-w-md text-body-sm text-muted-foreground">
          Your secure session cookie has expired. Sign in again to continue where you left off.
        </p>
      </div>
      <Button type="button" onClick={onSignIn} className="min-h-10 gap-2">
        <LogIn className="size-4" aria-hidden="true" />
        Sign in again
      </Button>
    </section>
  );
}

export function FeatureUnavailable({
  featureName = "This capability",
  planHint = "Upgrade your Brezza subscription plan to unlock this module.",
  action,
}: {
  featureName?: string;
  planHint?: string;
  action?: ReactNode;
}) {
  return (
    <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-6 py-10 text-center shadow-xs">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
        <Sparkles className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h2 className="text-title-lg font-semibold text-foreground">
          {featureName} is not enabled on your plan
        </h2>
        <p className="max-w-md text-body-sm text-muted-foreground">{planHint}</p>
      </div>
      {action}
    </section>
  );
}

export type SyncStateKind =
  | "online"
  | "offline"
  | "syncing"
  | "pending"
  | "failed";

export function SyncStatusBadge({
  state,
  pendingCount = 0,
}: {
  state: SyncStateKind;
  pendingCount?: number;
}) {
  const config: Record<
    SyncStateKind,
    { label: string; tone: string; Icon: typeof Wifi }
  > = {
    online: {
      label: "Synced",
      tone: "bg-success-soft text-success-soft-foreground border-success/20",
      Icon: Wifi,
    },
    offline: {
      label: pendingCount > 0 ? `Offline · ${pendingCount} queued` : "Offline",
      tone: "bg-warning-soft text-warning-soft-foreground border-warning/25",
      Icon: CloudOff,
    },
    syncing: {
      label: "Syncing…",
      tone: "bg-info-soft text-info-soft-foreground border-info/25",
      Icon: RefreshCw,
    },
    pending: {
      label: `${pendingCount} pending sync`,
      tone: "bg-warning-soft text-warning-soft-foreground border-warning/25",
      Icon: RefreshCw,
    },
    failed: {
      label: "Sync failed",
      tone: "bg-destructive-soft text-destructive-soft-foreground border-destructive/25",
      Icon: CloudOff,
    },
  };

  const { label, tone, Icon } = config[state];
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-label-sm font-semibold",
        tone,
      )}
    >
      <Icon
        className={cn("size-3.5", state === "syncing" && "animate-spin")}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
