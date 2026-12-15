import { httpClient } from "@/lib/api/http-client";
import type { PaginationMeta } from "@/lib/pagination";

export interface PrintJobRecord {
  printJobId: string;
  outletId: string;
  outletName: string;
  receiptId: string;
  receiptNumber: string;
  orderId: string;
  format: string;
  status: string;
  isReprint: boolean;
  reason: string | null;
  createdAt: string;
}

export async function fetchPrintJobsPage(
  params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
  },
  signal?: AbortSignal,
): Promise<{ items: PrintJobRecord[]; pagination: PaginationMeta }> {
  const res = await httpClient.get<{
    data: PrintJobRecord[];
    meta?: { pagination?: PaginationMeta };
  }>("/printing/jobs", {
    params: {
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 20,
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.status && params.status !== "all"
        ? { status: params.status }
        : {}),
    },
    signal,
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

export async function reprintPrintJob(printJobId: string, reason?: string) {
  const res = await httpClient.post<{ data: unknown }>(
    `/printing/jobs/${encodeURIComponent(printJobId)}/reprint`,
    reason ? { reason } : {},
  );
  return res.data.data;
}
