import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { cn } from "@/lib/utils";

interface OfflineBannerProps {
  className?: string;
  message?: string;
}

export function OfflineBanner({
  className,
  message = "You are offline. Changes are queued locally and will sync once reconnected.",
}: OfflineBannerProps) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center gap-2.5 rounded-xl border border-warning/30 bg-warning-soft px-4 py-2.5 text-body-sm text-warning-soft-foreground",
        className,
      )}
    >
      <WifiOff className="size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0">{message}</span>
    </div>
  );
}
