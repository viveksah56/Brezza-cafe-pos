import { httpClient } from "@/lib/api/http-client";
import type { SyncEventStatus, SyncResolutionStatus } from "../enums/sync.enum";

export interface SyncBootstrapResponse {
  catalogVersion: string;
  pricingVersion: string;
  protocolVersion: number;
  serverTimeIso: string;
  cursor: string;
  outlet: {
    outletId: string;
    slug: string;
    name: string;
    vatRateBp: number;
    serviceChargeBp: number;
    timezone: string;
  };
  categories: Array<{
    categoryId: string;
    slug: string;
    nameEn: string;
    nameNe: string | null;
    sortOrder: number;
  }>;
  items: Array<{
    itemId: string;
    slug: string;
    sku: string;
    categoryId: string;
    nameEn: string;
    nameNe: string | null;
    effectivePricePaisa: string;
    taxMode: string;
  }>;
}

export interface SyncConflictItem {
  conflictId: string;
  outletId: string;
  deviceId: string;
  eventId: string;
  clientOrderUuid: string | null;
  conflictType: string;
  status: SyncResolutionStatus;
  reason: string;
  localSnapshot: Record<string, unknown>;
  serverSnapshot: Record<string, unknown>;
  capturedPaisa: string;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export async function fetchSyncBootstrap(outletId?: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: SyncBootstrapResponse;
  }>("/sync/bootstrap", { params: outletId ? { outletId } : undefined });
  return res.data.data;
}

export async function issueDeviceOfflineLease(
  deviceId: string,
  payload: { outletId: string; catalogVersion: string; durationHours?: number },
) {
  const res = await httpClient.post<{
    success: boolean;
    data: {
      leaseId: string;
      expiresAt: string;
      serverTimeIso: string;
      signature: string;
    };
  }>(`/sync/devices/${deviceId}/offline-lease`, payload);
  return res.data.data;
}

export async function pushSyncEventsApi(events: unknown[]) {
  const res = await httpClient.post<{
    success: boolean;
    data: {
      results: Array<{
        eventId: string;
        outcome: SyncEventStatus;
        serverOrderId?: string | null;
        conflictId?: string | null;
        code?: string;
      }>;
    };
  }>("/sync/push", { events });
  return res.data.data;
}

export async function pullSyncChangesApi(since?: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: { cursor: string; hasMore: boolean; changes: unknown[] };
  }>("/sync/pull", { params: since ? { since } : undefined });
  return res.data.data;
}

export async function sendSyncHeartbeatApi(payload: {
  deviceId: string;
  pendingCount: number;
  conflictCount: number;
  lastCursor?: string;
  storageWarn?: boolean;
  clientTimeIso: string;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: { serverTimeIso: string; clockSkewMs: number; clockSkewAlert: boolean };
  }>("/sync/heartbeat", payload);
  return res.data.data;
}

export async function fetchSyncStatusApi() {
  const res = await httpClient.get<{
    success: boolean;
    data: {
      openConflicts: number;
      devices: Array<{
        deviceId: string;
        outletId: string | null;
        pendingCount: number;
        conflictCount: number;
        lastContactAt: string;
        storageWarn: boolean;
      }>;
    };
  }>("/sync/status");
  return res.data.data;
}

export async function fetchSyncConflictsApi(): Promise<SyncConflictItem[]> {
  const res = await httpClient.get<{
    success: boolean;
    data: SyncConflictItem[];
  }>("/sync/conflicts");
  return res.data.data;
}

export async function resolveSyncConflictApi(
  conflictId: string,
  payload: {
    status: "approved_compensating" | "rejected_voided" | "dismissed";
    note: string;
  },
) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/sync/conflicts/${conflictId}/resolve`,
    payload,
  );
  return res.data.data;
}
