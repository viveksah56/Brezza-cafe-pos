import type { DeviceSyncStatus } from "../api/admin-devices.api";

export function formatTimestamp(value: string | null): string {
  if (!value) return "Never";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function getSyncStatusBadgeClass(status: DeviceSyncStatus): string {
  switch (status) {
    case "online":
      return "bg-success-soft text-success-soft-foreground";
    case "delayed":
      return "bg-warning-soft text-warning-soft-foreground";
    case "error":
    case "revoked":
      return "bg-destructive-soft text-destructive-soft-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}
