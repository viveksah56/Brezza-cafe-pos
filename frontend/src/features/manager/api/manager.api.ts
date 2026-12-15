import { httpClient } from "@/lib/api/http-client";

export interface ManagerOutletSummary {
  outletId: string;
  slug: string;
  name: string;
  address: string | null;
  vatRateBp: number;
  serviceChargeBp: number;
  openOrders: number;
  openShifts: number;
  lowStockAlerts: number;
  todayNetSalesPaisa: string;
  todayCompletedOrders: number;
}

export interface ManagerDashboardData {
  businessDate: string;
  refreshedAt: string;
  outletScope: string;
  authorizedOutlets: Array<{ outletId: string; name: string; slug: string }>;
  approvalLimitsPaisa: {
    expense: string | null;
    purchaseOrder: string | null;
  };
  sales: {
    netSalesPaisa: string;
    completedOrderCount: number;
    averageBillPaisa: string;
    cashCollectedPaisa: string;
  };
  operations: {
    activeOrders: number;
    preparingOrders: number;
    readyOrders: number;
    occupiedTables: number;
    totalTables: number;
    openShifts: number;
    failedPrintJobs: number;
    openSyncConflicts: number;
  };
  inventory: {
    lowStockItems: number;
    pendingPurchaseOrders: number;
  };
  approvals: {
    pendingExpenses: number;
    pendingPurchaseOrders: number;
    cashDiscrepancyShifts: number;
    pendingCount: number;
  };
  staffOnDuty: Array<{
    shiftId: string;
    shiftSlug: string;
    userId: string;
    name: string;
    role: string;
    outletId: string;
    outletName: string;
    openedAt: string;
    openingFloatPaisa: string;
  }>;
  hourlySales: Array<{
    hour: string;
    salesPaisa: string;
    orders: number;
  }>;
  paymentBreakdown: Array<{
    method: string;
    amountPaisa: string;
  }>;
  alerts: Array<{
    id: string;
    category: string;
    severity: "critical" | "warning" | "info";
    title: string;
    detail: string;
    targetRoute: string;
  }>;
}

export interface ManagerOperationsData {
  businessDate: string;
  outletScope: string;
  closingReady: boolean;
  cashDiscrepanciesCount: number;
  checks: Array<{
    key: string;
    label: string;
    count: number;
    ready: boolean;
    targetRoute: string;
  }>;
}

export interface ManagerApprovalItem {
  id: string;
  recordId: string;
  approvalType: "expense" | "purchase_order";
  reference: string;
  title: string;
  category: string;
  outletId: string;
  outletName: string;
  requestedBy: string;
  amountPaisa: string;
  status: string;
  withinManagerLimit: boolean;
  requiresOwnerEscalation: boolean;
  selfCreated: boolean;
  canApprove: boolean;
  createdAt: string;
}

export interface ManagerApprovalsResponse {
  limitsPaisa: {
    expense: string | null;
    purchaseOrder: string | null;
  };
  items: ManagerApprovalItem[];
  cashDiscrepancies: Array<{
    shiftId: string;
    slug: string;
    outletId: string;
    outletName: string;
    cashierName: string;
    expectedCashPaisa: string;
    countedCashPaisa: string;
    variancePaisa: string;
    closedAt: string | null;
  }>;
}

export async function fetchManagerDashboard(
  outletId?: string,
  signal?: AbortSignal,
): Promise<ManagerDashboardData> {
  const res = await httpClient.get<{ data: ManagerDashboardData }>(
    "/manager/dashboard",
    {
      params: outletId ? { outletId } : undefined,
      signal,
    },
  );
  return res.data.data;
}

export async function fetchManagerOutlets(
  signal?: AbortSignal,
): Promise<ManagerOutletSummary[]> {
  const res = await httpClient.get<{ data: ManagerOutletSummary[] }>(
    "/manager/outlets",
    { signal },
  );
  return res.data.data;
}

export async function fetchManagerOperations(
  outletId?: string,
  signal?: AbortSignal,
): Promise<ManagerOperationsData> {
  const res = await httpClient.get<{ data: ManagerOperationsData }>(
    "/manager/operations",
    {
      params: outletId ? { outletId } : undefined,
      signal,
    },
  );
  return res.data.data;
}

export async function fetchManagerApprovals(
  params: { outletId?: string; status?: "pending" | "history" | "all" },
  signal?: AbortSignal,
): Promise<ManagerApprovalsResponse> {
  const res = await httpClient.get<{ data: ManagerApprovalsResponse }>(
    "/manager/approvals",
    {
      params,
      signal,
    },
  );
  return res.data.data;
}

export async function decideManagerApproval(input: {
  type: "expense" | "purchase_order";
  id: string;
  decision: "approve" | "reject";
  reason?: string;
}) {
  const res = await httpClient.post(
    `/manager/approvals/${input.type}/${encodeURIComponent(input.id)}/decision`,
    {
      decision: input.decision,
      ...(input.reason ? { reason: input.reason } : {}),
    },
  );
  return res.data;
}

export async function downloadManagerOperationsDocument(
  format: "pdf" | "xlsx",
  outletId?: string,
): Promise<void> {
  const res = await httpClient.get(`/manager/export/operations.${format}`, {
    params: outletId ? { outletId } : undefined,
    responseType: "blob",
  });
  const blob = new Blob([res.data]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `brezza-manager-operations.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
