import { httpClient } from "@/lib/api/http-client";
import type { ListQueryParams, PaginationMeta } from "@/lib/pagination";

export type DeviceSyncStatus =
  | "online"
  | "delayed"
  | "offline"
  | "error"
  | "revoked";

export interface SyncErrorEntry {
  code: string;
  message: string;
  clientUuid?: string;
  at: string;
}

export interface AdminDeviceListItem {
  slug: string;
  name: string;
  platform: "android" | "ios" | "web";
  appVersion: string | null;
  syncStatus: DeviceSyncStatus;
  lastSeenAt: string | null;
  lastSyncAt: string | null;
  lastReportedAt: string | null;
  pendingOrdersCount: number;
  revokedAt: string | null;
  createdAt: string;
  tenant: { slug: string; name: string };
  outlet: { slug: string; name: string } | null;
}

export interface AdminDeviceDetails extends AdminDeviceListItem {
  recentSyncErrors: SyncErrorEntry[];
  tenant: { slug: string; name: string; planId: string; status: string };
  outlet: { slug: string; name: string; address: string | null } | null;
  auditHistory: Array<{
    slug: string;
    action: string;
    severity: string;
    reason: string | null;
    createdAt: string;
    actor: { slug: string; name: string; role: string } | null;
  }>;
}

export interface AdminDevicesResponse {
  devices: AdminDeviceListItem[];
  filters: {
    tenants: Array<{ slug: string; name: string }>;
    outlets: Array<{ slug: string; name: string; tenantSlug: string }>;
  };
}

export async function fetchAdminDevicesPage(
  params: ListQueryParams<"name" | "syncStatus" | "lastSeenAt" | "createdAt"> & {
    tenantSlug?: string;
    outletSlug?: string;
    status?: string;
  },
  signal?: AbortSignal,
): Promise<AdminDevicesResponse & { pagination: PaginationMeta }> {
  const cleanParams: Record<string, string | number> = {};
  if (params.page) cleanParams.page = params.page;
  if (params.pageSize) cleanParams.pageSize = params.pageSize;
  if (params.sortBy) cleanParams.sortBy = params.sortBy;
  if (params.sortOrder) cleanParams.sortOrder = params.sortOrder;
  if (params.tenantSlug && params.tenantSlug !== "all") {
    cleanParams.tenantSlug = params.tenantSlug;
  }
  if (params.outletSlug && params.outletSlug !== "all") {
    cleanParams.outletSlug = params.outletSlug;
  }
  if (params.status && params.status !== "all") {
    cleanParams.status = params.status;
  }
  if (params.search?.trim()) {
    cleanParams.search = params.search.trim();
  }

  const res = await httpClient.get<{
    success: boolean;
    data: AdminDevicesResponse;
    meta?: { pagination?: PaginationMeta };
  }>("/admin/devices", { params: cleanParams, signal });
  return {
    ...res.data.data,
    pagination: res.data.meta?.pagination ?? {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      totalItems: res.data.data.devices.length,
      totalPages: res.data.data.devices.length > 0 ? 1 : 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

export async function fetchAdminDevices(params: {
  tenantSlug?: string;
  outletSlug?: string;
  status?: string;
  search?: string;
}) {
  const res = await fetchAdminDevicesPage(params);
  return { devices: res.devices, filters: res.filters };
}

export async function fetchAdminDeviceDetails(slug: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: AdminDeviceDetails;
  }>(`/admin/devices/${slug}`);
  return res.data.data;
}

export async function revokeAdminDevice(payload: {
  slug: string;
  reason: string;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: { slug: string; syncStatus: string; revokedAt: string };
  }>(`/admin/devices/${payload.slug}/revoke`, { reason: payload.reason });
  return res.data.data;
}
