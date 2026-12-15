import { httpClient } from "@/lib/api/http-client";
import type { ListQueryParams, PaginationMeta } from "@/lib/pagination";

export interface ExpenseCategory {
  categoryId: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface ExpenseItem {
  expenseId: string;
  slug: string;
  outletId: string;
  outletName: string;
  outletSlug: string;
  categoryId: string;
  categoryName: string;
  description: string;
  amountPaisa: string;
  amountNpr: number;
  expenseDate: string;
  paymentMethod: string;
  payee: string | null;
  notes: string | null;
  status: "draft" | "approved" | "rejected" | "paid" | "reversed";
  createdByName: string;
  approvedAt: string | null;
  paidAt: string | null;
  reversedAt: string | null;
  reversalReason: string | null;
  createdAt: string;
}

export async function fetchExpenseCategories(): Promise<ExpenseCategory[]> {
  const res = await httpClient.get<{ success: boolean; data: ExpenseCategory[] }>(
    "/expenses/categories",
  );
  return res.data.data;
}

export async function createExpenseCategory(payload: {
  name: string;
  description?: string;
}) {
  const res = await httpClient.post<{ success: boolean; data: ExpenseCategory }>(
    "/expenses/categories",
    payload,
  );
  return res.data.data;
}

export async function fetchExpensesPage(
  params?: ListQueryParams<"expenseDate" | "amountPaisa" | "createdAt" | "status"> & {
    outletSlug?: string;
    status?: string;
    categoryId?: string;
    q?: string;
  },
  signal?: AbortSignal,
): Promise<{ items: ExpenseItem[]; pagination: PaginationMeta }> {
  const res = await httpClient.get<{
    success: boolean;
    data: ExpenseItem[];
    meta?: { pagination?: PaginationMeta };
  }>("/expenses", {
    signal,
    params: {
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.pageSize ? { pageSize: params.pageSize } : {}),
      ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
      ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
      ...(params?.outletSlug && params.outletSlug !== "all"
        ? { outletSlug: params.outletSlug }
        : {}),
      ...(params?.status && params.status !== "all"
        ? { status: params.status }
        : {}),
      ...(params?.categoryId && params.categoryId !== "all"
        ? { categoryId: params.categoryId }
        : {}),
      ...(params?.q?.trim() || params?.search?.trim()
        ? { q: (params?.q ?? params?.search)?.trim() }
        : {}),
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

export async function fetchExpenses(params?: {
  outletSlug?: string;
  status?: string;
  categoryId?: string;
  q?: string;
}): Promise<ExpenseItem[]> {
  const page = await fetchExpensesPage(params);
  return page.items;
}

export async function createExpense(payload: {
  outletSlug?: string;
  categoryId: string;
  description: string;
  amountPaisa: string;
  paymentMethod: "cash" | "bank_transfer" | "esewa" | "khalti" | "fonepay" | "card";
  payee?: string;
  notes?: string;
  submitAsApproved?: boolean;
}) {
  const res = await httpClient.post<{ success: boolean; data: ExpenseItem }>(
    "/expenses",
    payload,
  );
  return res.data.data;
}

export async function transitionExpense(
  slug: string,
  action: "approve" | "reject" | "pay" | "reverse",
  reason?: string,
) {
  const res = await httpClient.post<{ success: boolean; data: ExpenseItem }>(
    `/expenses/${slug}/${action}`,
    action === "reverse" ? { reason } : {},
  );
  return res.data.data;
}
