import { RefreshCw, Wifi, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { runOutboxSyncOnce } from "../services/sync-engine";

export function SyncStatusBar(props: {
  tenantSlug?: string;
  outletId?: string;
  deviceSlug?: string | null;
  deviceId?: string | null;
  pendingCount?: number;
}) {
  const [online, setOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleManualSync = async () => {
    if (
      !props.tenantSlug ||
      !props.outletId ||
      !props.deviceSlug ||
      !props.deviceId
    ) {
      notify.info("Device enrollment required for outbox sync.");
      return;
    }
    setSyncing(true);
    try {
      const res = await runOutboxSyncOnce({
        tenantSlug: props.tenantSlug,
        outletId: props.outletId,
        deviceSlug: props.deviceSlug,
        deviceId: props.deviceId,
      });
      notify.success(
        `Sync complete · ${res.remainingPending} pending · ${res.conflictCount} conflicts`,
      );
    } catch {
      notify.error("Sync failed — queued events remain safely stored locally.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge
        variant="secondary"
        className={
          online
            ? "gap-1.5 rounded-full bg-success-soft px-3 py-1 text-success-soft-foreground"
            : "gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-warning-soft-foreground"
        }
      >
        {online ? (
          <Wifi className="size-3.5" aria-hidden="true" />
        ) : (
          <WifiOff className="size-3.5" aria-hidden="true" />
        )}
        <span>{online ? "Online" : "Offline (Cash Only)"}</span>
      </Badge>
      {props.pendingCount ? (
        <Badge variant="outline" className="rounded-full">
          {props.pendingCount} Pending Sync
        </Badge>
      ) : null}
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-8 px-2.5 text-xs"
        onClick={handleManualSync}
        disabled={!online || syncing}
      >
        <RefreshCw
          className={`mr-1 size-3.5 ${syncing ? "animate-spin" : ""}`}
          aria-hidden="true"
        />
        Sync Now
      </Button>
    </div>
  );
}
