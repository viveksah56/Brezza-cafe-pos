import { httpClient } from "@/lib/api/http-client";
import type { ListQueryParams, PaginationMeta } from "@/lib/pagination";
import type { CafePaymentRecord } from "./admin-cafes.api";

export interface AdminCafeDetail {
  slug: string;
  name: string;
  panVatNo: string | null;
  planId: string;
  status: string;
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  createdAt: string;
  owner: {
    slug: string;
    name: string;
    email: string | null;
    phone: string | null;
    isVerified: boolean;
    status: string;
    invitationStatus: "Accepted" | "Pending";
  } | null;
  onboarding: {
    accountCreated: boolean;
    branchAdded: boolean;
    ownerAccepted: boolean;
    terminalRegistered: boolean;
  };
  outlets: Array<{
    slug: string;
    name: string;
    address: string | null;
    vatRateBp: number;
    serviceChargeBp: number;
    createdAt: string;
  }>;
  devices: Array<{
    slug: string;
    name: string;
    platform: string;
    appVersion: string | null;
    lastSeenAt: string | null;
    lastSyncAt: string | null;
    pendingOrdersCount: number;
    revokedAt: string | null;
    outlet: { slug: string; name: string } | null;
  }>;
  payments: CafePaymentRecord[];
  activity: Array<{
    slug: string;
    action: string;
    entity: string;
    severity: string;
    reason: string | null;
    createdAt: string;
    actor: { slug: string; name: string; role: string } | null;
  }>;
}

export interface PlatformPlan {
  planId: string;
  name: string;
  priceNpr: number;
  maxBranches: number;
  maxStaff: number;
  features: string[];
}

export interface SupportCaseItem {
  slug: string;
  tenant: { slug: string; name: string };
  branchName: string | null;
  deviceSlug: string | null;
  issue: string;
  notes: string | null;
  status: "open" | "investigating" | "resolved";
  sessionReason: string | null;
  sessionExpiresAt: string | null;
  assignedTo: { slug: string; name: string; role: string } | null;
  createdAt: string;
}

export interface AdminUserItem {
  slug: string;
  name: string;
  email: string | null;
  role: string;
  isActive: boolean;
  status: string;
  createdAt: string;
}

export interface PlatformSettings {
  supportEmail: string;
  supportPhone: string;
  maintenanceNotice: string;
  minSupportedAppVersion: string;
  gracePeriodDays: number;
}

export async function fetchAdminCafeDetail(slug: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: AdminCafeDetail;
  }>(`/admin/cafes/${slug}`);
  return res.data.data;
}

export async function addCafeBranch(
  slug: string,
  payload: { name: string; address?: string },
) {
  const res = await httpClient.post<{
    success: boolean;
    data: { slug: string; name: string };
  }>(`/admin/cafes/${slug}/branches`, payload);
  return res.data.data;
}

export async function resendCafeInvite(slug: string) {
  const res = await httpClient.post<{
    success: boolean;
    data: { sentTo: string };
  }>(`/admin/cafes/${slug}/resend-invite`, {});
  return res.data.data;
}

export async function fetchPlatformPlans() {
  const res = await httpClient.get<{ success: boolean; data: PlatformPlan[] }>(
    "/admin/plans",
  );
  return res.data.data;
}

export async function createPlatformPlan(payload: PlatformPlan) {
  const res = await httpClient.post<{ success: boolean; data: PlatformPlan }>(
    "/admin/plans",
    payload,
  );
  return res.data.data;
}

export async function updatePlatformPlan(
  planId: string,
  payload: Partial<Omit<PlatformPlan, "planId">>,
) {
  const res = await httpClient.patch<{ success: boolean; data: PlatformPlan }>(
    `/admin/plans/${planId}`,
    payload,
  );
  return res.data.data;
}

export interface SupportCasesSummary {
  totalCases: number;
  openCount: number;
  resolvedCount: number;
}

export async function fetchSupportCasesPage(
  params?: ListQueryParams<"createdAt" | "status" | "issue"> & {
    status?: string;
  },
  signal?: AbortSignal,
): Promise<{
  items: SupportCaseItem[];
  pagination: PaginationMeta;
  summary?: SupportCasesSummary;
}> {
  const res = await httpClient.get<{
    success: boolean;
    data: SupportCaseItem[];
    meta?: { pagination?: PaginationMeta; summary?: SupportCasesSummary };
  }>("/admin/support", {
    signal,
    params: {
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.pageSize ? { pageSize: params.pageSize } : {}),
      ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
      ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
      ...(params?.status && params.status !== "all"
        ? { status: params.status }
        : {}),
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
    summary: res.data.meta?.summary,
  };
}

export async function fetchSupportCases() {
  const page = await fetchSupportCasesPage({ page: 1, pageSize: 50 });
  return page.items;
}

export async function createSupportCase(payload: {
  tenantSlug: string;
  branchName?: string;
  deviceSlug?: string;
  issue: string;
  notes?: string;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: SupportCaseItem;
  }>("/admin/support", payload);
  return res.data.data;
}

export async function startSupportSession(
  caseSlug: string,
  payload: { reason: string; durationMinutes: number },
) {
  const res = await httpClient.post<{
    success: boolean;
    data: { slug: string; sessionExpiresAt: string };
  }>(`/admin/support/${caseSlug}/session`, payload);
  return res.data.data;
}

export async function fetchAdminUsersPage(
  params?: ListQueryParams<"name" | "email" | "role" | "createdAt">,
  signal?: AbortSignal,
): Promise<{ items: AdminUserItem[]; pagination: PaginationMeta }> {
  const res = await httpClient.get<{
    success: boolean;
    data: AdminUserItem[];
    meta?: { pagination?: PaginationMeta };
  }>("/admin/users", {
    signal,
    params: {
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.pageSize ? { pageSize: params.pageSize } : {}),
      ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
      ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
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

export async function fetchAdminUsers() {
  const page = await fetchAdminUsersPage({ page: 1, pageSize: 50 });
  return page.items;
}

export async function inviteAdminUser(payload: {
  name: string;
  email: string;
  role: "platform_admin" | "admin";
  password: string;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: AdminUserItem;
  }>("/admin/users", payload);
  return res.data.data;
}

export async function updateAdminUserStatus(slug: string, isActive: boolean) {
  const res = await httpClient.patch<{
    success: boolean;
    data: { slug: string; isActive: boolean };
  }>(`/admin/users/${slug}/status`, { isActive });
  return res.data.data;
}

export async function fetchPlatformSettings() {
  const res = await httpClient.get<{
    success: boolean;
    data: PlatformSettings;
  }>("/admin/settings");
  return res.data.data;
}

export async function updatePlatformSettings(
  payload: Partial<PlatformSettings>,
) {
  const res = await httpClient.patch<{
    success: boolean;
    data: PlatformSettings;
  }>("/admin/settings", payload);
  return res.data.data;
}
