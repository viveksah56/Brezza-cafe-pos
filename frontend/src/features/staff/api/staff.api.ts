import { httpClient } from "@/lib/api/http-client";
import type { ListQueryParams, PaginationMeta } from "@/lib/pagination";

export interface StaffMember {
  slug: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  isActive: boolean;
  status: string;
  hasPin: boolean;
  pinLockedUntil: string | null;
  createdAt: string;
}

export async function fetchTenantStaffPage(
  params?: ListQueryParams<"name" | "role" | "createdAt" | "isActive"> & {
    includeInactive?: boolean;
    role?: string;
  },
  signal?: AbortSignal,
): Promise<{ items: StaffMember[]; pagination: PaginationMeta }> {
  const res = await httpClient.get<{
    success: boolean;
    data: StaffMember[];
    meta?: { pagination?: PaginationMeta };
  }>("/tenant/staff", {
    signal,
    params: {
      includeInactive: params?.includeInactive ?? true,
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.pageSize ? { pageSize: params.pageSize } : {}),
      ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
      ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
      ...(params?.role && params.role !== "all" ? { role: params.role } : {}),
      ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
    },
  });
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination ?? {
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 20,
      totalItems: res.data.data.length,
      totalPages: res.data.data.length > 0 ? 1 : 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

export async function fetchTenantStaff(includeInactive = true) {
  const page = await fetchTenantStaffPage({ includeInactive, page: 1, pageSize: 50 });
  return page.items;
}

export async function createStaffMember(payload: {
  name: string;
  email?: string;
  phone?: string;
  role: string;
  pin?: string;
}) {
  const res = await httpClient.post<{ success: boolean; data: StaffMember }>(
    "/tenant/staff",
    payload,
  );
  return res.data.data;
}

export async function resetStaffPin(
  slug: string,
  payload: { pin: string; reason: string },
) {
  const res = await httpClient.post<{
    success: boolean;
    data: { slug: string; name: string; hasPin: boolean };
  }>(`/tenant/staff/${slug}/reset-pin`, payload);
  return res.data.data;
}

export interface TenantDeviceItem {
  slug: string;
  name: string;
  platform: "android" | "ios" | "web";
  lastSeenAt: string | null;
  revokedAt: string | null;
  outlet: { slug: string; name: string } | null;
}

export interface AuditAccessEvent {
  slug: string;
  action: string;
  entity: string;
  entitySlug: string | null;
  severity: "info" | "notice" | "warning" | "critical";
  reason: string | null;
  createdAt: string;
  actor: { slug: string; name: string; role: string } | null;
  approver: { slug: string; name: string; role: string } | null;
}

export async function fetchTenantDevices() {
  const res = await httpClient.get<{ success: boolean; data: TenantDeviceItem[] }>(
    "/devices",
  );
  return res.data.data;
}

export async function revokeTenantDevice(slug: string) {
  const res = await httpClient.delete<{ success: boolean; data: unknown }>(
    `/devices/${slug}`,
  );
  return res.data.data;
}

export async function fetchAccessAuditEvents(limit = 50) {
  const res = await httpClient.get<{
    success: boolean;
    data: { items: AuditAccessEvent[]; nextCursor: string | null };
  }>("/audit/events", { params: { limit } });
  return res.data.data;
}

export async function exportAccessAuditCsv() {
  const res = await httpClient.post<string>("/audit/exports", {});
  return res.data;
}

export async function updateStaffStatus(
  slug: string,
  payload: { isActive: boolean; reason?: string },
) {
  const res = await httpClient.patch<{
    success: boolean;
    data: { slug: string; name: string; isActive: boolean; status: string };
  }>(`/tenant/staff/${slug}/status`, payload);
  return res.data.data;
}
