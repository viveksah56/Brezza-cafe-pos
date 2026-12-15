import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_CLASS_MAP: Record<string, string> = {
  active: "bg-success-soft text-success-soft-foreground",
  online: "bg-success-soft text-success-soft-foreground",
  accepted: "bg-success-soft text-success-soft-foreground",
  resolved: "bg-success-soft text-success-soft-foreground",
  paid: "bg-success-soft text-success-soft-foreground",
  ready: "bg-success-soft text-success-soft-foreground",
  trial: "bg-primary-soft text-primary-ink",
  notice: "bg-primary-soft text-primary-ink",
  preparing: "bg-primary-soft text-primary-ink",
  investigating: "bg-primary-soft text-primary-ink",
  past_due: "bg-warning-soft text-warning-soft-foreground",
  delayed: "bg-warning-soft text-warning-soft-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
  pending: "bg-warning-soft text-warning-soft-foreground",
  occupied: "bg-warning-soft text-warning-soft-foreground",
  suspended: "bg-destructive-soft text-destructive-soft-foreground",
  cancelled: "bg-destructive-soft text-destructive-soft-foreground",
  error: "bg-destructive-soft text-destructive-soft-foreground",
  revoked: "bg-destructive-soft text-destructive-soft-foreground",
  critical: "bg-destructive-soft text-destructive-soft-foreground",
  voided: "bg-destructive-soft text-destructive-soft-foreground",
  refunded: "bg-destructive-soft text-destructive-soft-foreground",
  offline: "bg-muted text-muted-foreground",
  inactive: "bg-muted text-muted-foreground",
  info: "bg-muted text-muted-foreground",
  open: "bg-muted text-foreground",
  available: "bg-success-soft text-success-soft-foreground",
};

interface StatusBadgeProps<TStatus extends string = string> {
  status: TStatus;
  label?: string;
  className?: string;
}

export function StatusBadge<TStatus extends string = string>({
  status,
  label,
  className,
}: StatusBadgeProps<TStatus>) {
  const key = status.toLowerCase();
  const colorClass =
    STATUS_CLASS_MAP[key] ?? "bg-muted text-muted-foreground";

  return (
    <Badge
      variant="secondary"
      className={cn(
        "inline-flex min-h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium capitalize ring-1 ring-inset ring-current/15",
        colorClass,
        className,
      )}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      <span>{label ?? status.replaceAll("_", " ")}</span>
    </Badge>
  );
}
