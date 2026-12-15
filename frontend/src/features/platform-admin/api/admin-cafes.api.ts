import { httpClient } from "@/lib/api/http-client";
import type { ListQueryParams, PaginationMeta } from "@/lib/pagination";

export type TenantStatus =
  | "trial"
  | "active"
  | "past_due"
  | "suspended"
  | "cancelled";

export type PlanId = "starter" | "pro" | "enterprise";

export type SubscriptionPaymentMethod =
  | "cash"
  | "fonepay"
  | "bank_transfer"
  | "card";

export interface AdminCafeSummary {
  slug: string;
  name: string;
  panVatNo: string | null;
  planId: PlanId | string;
  status: TenantStatus;
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  createdAt: string;
  counts: {
    outlets: number;
    devices: number;
    users: number;
  };
  owner: {
    slug: string;
    name: string;
    email: string | null;
    phone: string | null;
  } | null;
  latestPayment: {
    slug: string;
    amountNpr: number;
    paymentMethod: SubscriptionPaymentMethod;
    periodEnd: string;
    createdAt: string;
  } | null;
}

export interface CafePaymentRecord {
  slug: string;
  planId: string;
  amountNpr: number;
  paymentMethod: SubscriptionPaymentMethod;
  referenceNo: string | null;
  periodStart: string;
  periodEnd: string;
  notes: string | null;
  createdAt: string;
  recordedBy: {
    slug: string;
    name: string;
    role: string;
  } | null;
}

export interface AdminActivityItem {
  slug: string;
  action: string;
  entity: string;
  entitySlug: string | null;
  severity: "info" | "notice" | "warning" | "critical";
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    slug: string;
    name: string;
    role: string;
  } | null;
  tenant: {
    slug: string;
    name: string;
  } | null;
}

export async function fetchAdminCafesPage(
  params?: ListQueryParams<"name" | "planId" | "status" | "createdAt"> & {
    status?: string;
    planId?: string;
  },
  signal?: AbortSignal,
): Promise<{ items: AdminCafeSummary[]; pagination: PaginationMeta }> {
  const res = await httpClient.get<{
    success: boolean;
    data: AdminCafeSummary[];
    meta?: { pagination?: PaginationMeta };
  }>("/admin/cafes", {
    signal,
    params: {
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.pageSize ? { pageSize: params.pageSize } : {}),
      ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
      ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
      ...(params?.status && params.status !== "all"
        ? { status: params.status }
        : {}),
      ...(params?.planId && params.planId !== "all"
        ? { planId: params.planId }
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
  };
}

export async function fetchAdminCafes(params?: {
  status?: string;
  planId?: string;
  search?: string;
}) {
  const page = await fetchAdminCafesPage(params);
  return page.items;
}

export async function onboardCafe(payload: {
  businessName: string;
  panVatNo?: string;
  planId: PlanId;
  branchName: string;
  branchAddress?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone?: string;
  ownerPassword: string;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: { slug: string; name: string };
  }>("/admin/cafes", payload);
  return res.data.data;
}

export async function updateCafeSubscription(
  slug: string,
  payload: {
    planId: PlanId;
    status: TenantStatus;
    trialEndsAt?: string | null;
    subscriptionEndsAt?: string | null;
    reason: string;
  },
) {
  const res = await httpClient.patch<{
    success: boolean;
    data: AdminCafeSummary;
  }>(`/admin/cafes/${slug}/subscription`, payload);
  return res.data.data;
}

export async function fetchCafePayments(slug: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: {
      tenant: { slug: string; name: string };
      payments: CafePaymentRecord[];
    };
  }>(`/admin/cafes/${slug}/payments`);
  return res.data.data;
}

export async function recordCafePayment(
  slug: string,
  payload: {
    planId: PlanId;
    amountNpr: number;
    paymentMethod: SubscriptionPaymentMethod;
    referenceNo?: string;
    periodMonths: number;
    notes?: string;
  },
) {
  const res = await httpClient.post<{
    success: boolean;
    data: { payment: CafePaymentRecord };
  }>(`/admin/cafes/${slug}/payments`, payload);
  return res.data.data;
}

export async function fetchAdminActivity(params?: {
  severity?: string;
  search?: string;
  limit?: number;
}) {
  const res = await httpClient.get<{
    success: boolean;
    data: AdminActivityItem[];
  }>("/admin/activity", {
    params: {
      ...(params?.severity && params.severity !== "all"
        ? { severity: params.severity }
        : {}),
      ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
      limit: params?.limit ?? 80,
    },
  });
  return res.data.data;
}
