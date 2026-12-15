/* eslint-disable react-refresh/only-export-components */
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  succeeded: {
    label: "Confirmed",
    className: "border-success/30 bg-success-soft text-success-ink",
  },
  paid: {
    label: "Paid",
    className: "border-success/30 bg-success-soft text-success-ink",
  },
  pending: {
    label: "Pending",
    className: "border-warning/35 bg-warning-soft text-warning-ink",
  },
  initiating: {
    label: "Verifying",
    className: "border-info/30 bg-info-background text-info",
  },
  created: {
    label: "Created",
    className: "border-border bg-muted text-muted-foreground",
  },
  unknown: {
    label: "Uncertain · Verify",
    className: "border-warning/50 bg-warning-soft text-warning-ink",
  },
  failed: {
    label: "Failed",
    className: "border-destructive/40 bg-destructive-soft text-destructive-ink",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-border bg-muted text-muted-foreground",
  },
  expired: {
    label: "Expired",
    className: "border-border bg-muted text-muted-foreground",
  },
  requested: {
    label: "Refund Requested",
    className: "border-warning/35 bg-warning-soft text-warning-ink",
  },
  approved: {
    label: "Approved (Pending Settlement)",
    className: "border-info/30 bg-info-background text-info",
  },
  processing: {
    label: "Processing",
    className: "border-info/30 bg-info-background text-info",
  },
  rejected: {
    label: "Rejected",
    className: "border-destructive/40 bg-destructive-soft text-destructive-ink",
  },
  cash_drawer: {
    label: "Cash Drawer",
    className: "border-success/30 bg-success-soft text-success-ink",
  },
  manual_recorded: {
    label: "Manual Evidence",
    className: "border-warning/35 bg-warning-soft text-warning-ink",
  },
  khalti_lookup: {
    label: "Khalti Verified",
    className: "border-primary/30 bg-primary-soft text-primary-ink",
  },
  esewa_epay_verified: {
    label: "eSewa Verified",
    className: "border-success/30 bg-success-soft text-success-ink",
  },
  fonepay_verified: {
    label: "Fonepay Verified",
    className: "border-accent-solid/30 bg-accent text-accent-foreground",
  },
  nepalpay_verified: {
    label: "NEPALPAY Verified",
    className: "border-info/30 bg-info-background text-info",
  },
};

export const PROVIDER_DISPLAY_NAMES: Record<string, string> = {
  cash: "Cash",
  fonepay: "Fonepay QR",
  esewa: "eSewa",
  khalti: "Khalti",
  nepalpay: "NEPALPAY QR",
  manual_card: "Manual Card Terminal",
};

export function formatProviderDisplay(provider: string): string {
  return PROVIDER_DISPLAY_NAMES[provider.toLowerCase()] ?? provider;
}

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = status.toLowerCase();
  const cfg = STATUS_STYLES[key] ?? {
    label: status.replace(/_/g, " "),
    className: "border-border bg-muted text-foreground capitalize",
  };

  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        cfg.className,
        className,
      )}
    >
      {cfg.label}
    </Badge>
  );
}
