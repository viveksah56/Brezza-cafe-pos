/**
 * Canonical 10-state cross-platform connection & synchronization contract
 * aligned 1:1 with Flutter Mobile `SyncStatus`.
 */
export const ConnectionSyncState = {
  CONNECTING: "connecting",
  CONNECTED: "connected",
  RECONNECTING: "reconnecting",
  OFFLINE: "offline",
  STALE_DATA: "staleData",
  SYNC_PENDING: "syncPending",
  SYNC_PROCESSING: "syncProcessing",
  SYNC_FAILED: "syncFailed",
  CONFLICT_DETECTED: "conflictDetected",
  SYNC_COMPLETED: "syncCompleted",
} as const;

export type ConnectionSyncStateValue =
  (typeof ConnectionSyncState)[keyof typeof ConnectionSyncState];

export const CONNECTION_SYNC_LABELS: Record<
  ConnectionSyncStateValue,
  { en: string; ne: string }
> = {
  connecting: { en: "Connecting…", ne: "जडान हुँदैछ…" },
  connected: { en: "Connected", ne: "जडान भयो" },
  reconnecting: { en: "Reconnecting…", ne: "पुनः जडान हुँदैछ…" },
  offline: { en: "Offline", ne: "अफलाइन" },
  staleData: { en: "Stale Data", ne: "पुरानो डाटा" },
  syncPending: { en: "Sync Pending", ne: "सिंक बाँकी" },
  syncProcessing: { en: "Syncing…", ne: "सिंक हुँदैछ…" },
  syncFailed: { en: "Sync Failed", ne: "सिंक असफल" },
  conflictDetected: { en: "Conflict Detected", ne: "द्वन्द्व फेला पर्यो" },
  syncCompleted: { en: "Synced", ne: "सिंक पूरा भयो" },
};

/**
 * Bounded LRU event deduplicator & monotonic sequence guard preventing
 * duplicate event processing and out-of-order state regressions.
 */
export function createEventDeduplicator(maxWindow = 1000) {
  const seen = new Set<string>();
  let lastSequence = 0;

  return {
    accept(eventId: string, sequence = 0): boolean {
      if (seen.has(eventId)) return false;
      if (sequence > 0 && sequence < lastSequence) return false;
      seen.add(eventId);
      if (seen.size > maxWindow) {
        const oldest = seen.values().next().value;
        if (oldest !== undefined) seen.delete(oldest);
      }
      if (sequence > lastSequence) lastSequence = sequence;
      return true;
    },
    getLastSequence(): number {
      return lastSequence;
    },
    reset(): void {
      seen.clear();
      lastSequence = 0;
    },
  };
}

/**
 * Maps a committed backend sync entity type to targeted TanStack Query root keys.
 * Never invalidates the entire application cache for a single domain event.
 */
export function mapSyncEntityToQueryKeys(entityType: string): ReadonlyArray<readonly string[]> {
  switch (entityType) {
    case "order":
    case "kot":
      return [["orders"], ["kds"], ["tables"], ["dashboard"]];
    case "table":
      return [["tables"], ["waiter"]];
    case "payment":
    case "refund":
      return [["payments"], ["orders"], ["finance"], ["dashboard"]];
    case "menu":
    case "menu_item":
      return [["menu"], ["pos"]];
    case "inventory":
    case "stock_movement":
      return [["inventory"], ["menu"]];
    case "approval":
      return [["manager", "approvals"], ["dashboard"]];
    case "customer":
    case "udharo":
      return [["customers"], ["udharo"], ["finance"]];
    default:
      return [["sync", "status"]];
  }
}
