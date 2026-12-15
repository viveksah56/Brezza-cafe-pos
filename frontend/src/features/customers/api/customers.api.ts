import { httpClient } from "@/lib/api/http-client";
import type { ListQueryParams, PaginationMeta } from "@/lib/pagination";

export interface CustomerSummary {
  customerId: string;
  slug: string;
  name: string;
  nameNe: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  outstandingPaisa: string;
  creditLimitPaisa: string;
  isCreditFrozen: boolean;
  availablePoints: string;
  createdAt: string;
}

export interface CustomerDetail {
  customerId: string;
  slug: string;
  name: string;
  nameNe: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  status: string;
  consents: Array<{
    consentId: string;
    purpose: string;
    granted: boolean;
    noticeVersion: string;
    createdAt: string;
  }>;
  feedbacks: Array<{
    feedbackId: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  }>;
  credit: {
    creditLimitPaisa: string;
    outstandingPaisa: string;
    isFrozen: boolean;
    entries: Array<{
      entryId: string;
      entryType: string;
      amountPaisa: string;
      remainingPaisa: string;
      sourceRef: string | null;
      reason: string | null;
      createdAt: string;
    }>;
  };
  loyalty: {
    availablePoints: string;
    reservedPoints: string;
    lifetimeEarned: string;
    entries: Array<{
      entryId: string;
      entryType: string;
      points: string;
      sourceRef: string | null;
      reason: string | null;
      createdAt: string;
    }>;
  };
}

export async function fetchCustomersPage(
  params?: ListQueryParams<"name" | "createdAt" | "status">,
  signal?: AbortSignal,
): Promise<{ items: CustomerSummary[]; pagination: PaginationMeta }> {
  const res = await httpClient.get<{
    success: boolean;
    data: CustomerSummary[];
    meta?: { pagination?: PaginationMeta };
  }>("/customers", {
    signal,
    params: {
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.pageSize ? { pageSize: params.pageSize } : {}),
      ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
      ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
      ...(params?.search?.trim() ? { q: params.search.trim() } : {}),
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

export async function fetchCustomers(
  q?: string,
  signal?: AbortSignal,
): Promise<CustomerSummary[]> {
  const page = await fetchCustomersPage(q ? { search: q } : undefined, signal);
  return page.items;
}

export async function createCustomer(payload: {
  name: string;
  nameNe?: string;
  phone?: string;
  email?: string;
  notes?: string;
}) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    "/customers",
    payload,
  );
  return res.data.data;
}

export async function fetchCustomerDetail(
  customerId: string,
  signal?: AbortSignal,
): Promise<CustomerDetail> {
  const res = await httpClient.get<{ success: boolean; data: CustomerDetail }>(
    `/customers/${customerId}`,
    { signal },
  );
  return res.data.data;
}

export async function updateCreditPolicy(
  customerId: string,
  payload: { creditLimitPaisa: string; isFrozen?: boolean; reason: string },
) {
  const res = await httpClient.patch<{ success: boolean; data: unknown }>(
    `/customers/${customerId}/credit-policy`,
    payload,
  );
  return res.data.data;
}

export async function recordCreditRepayment(
  customerId: string,
  payload: {
    amountPaisa: string;
    operationKey: string;
    paymentMethod: string;
    reason?: string;
  },
) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/customers/${customerId}/credit-repayments`,
    payload,
  );
  return res.data.data;
}

export async function updateCustomerConsent(
  customerId: string,
  payload: { purpose: string; granted: boolean },
) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/customers/${customerId}/consents`,
    payload,
  );
  return res.data.data;
}
