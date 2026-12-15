import { httpClient } from "@/lib/api/http-client";

export interface CashierDashboardData {
  businessDate: string;
  outlet: { outletId: string; name: string; slug: string } | null;
  activeShift: {
    shiftId: string;
    slug: string;
    openedAt: string;
    openingFloatPaisa: string;
    expectedCashPaisa: string;
    cashInPaisa: string;
    cashOutPaisa: string;
    cashRefundsPaisa: string;
  } | null;
  kpis: {
    shiftSalesPaisa: string;
    completedOrders: number;
    cashCollectionsPaisa: string;
    digitalCollectionsPaisa: string;
    pendingPaymentPaisa: string;
    expectedCashPaisa: string;
    heldOrdersCount: number;
    failedPrintJobsCount: number;
  };
  recentOrders: Array<{
    orderId: string;
    orderNumber: string;
    orderType: string;
    status: string;
    lifecycleStatus: string;
    paymentMethod: string | null;
    totalPaisa: string;
    createdAt: string;
  }>;
  alerts: Array<{
    id: string;
    severity: "warning" | "critical" | "info";
    title: string;
    detail: string;
    targetRoute: string;
  }>;
}

export interface CashierRegisterData {
  outlet: { outletId: string; name: string; slug: string } | null;
  activeShift: {
    shiftId: string;
    slug: string;
    registerId: string | null;
    openedAt: string;
    openingFloatPaisa: string;
    summary: {
      expectedCashPaisa: string;
      cashSalesPaisa: string;
      cashRefundsPaisa: string;
      cashInPaisa: string;
      cashOutPaisa: string;
    } | null;
  } | null;
  registers: Array<{ registerId: string; name: string; deviceId: string | null }>;
  movements: Array<{
    movementId: string;
    type: string;
    amountPaisa: string;
    reason: string | null;
    createdAt: string;
  }>;
  recentShifts: Array<{
    shiftId: string;
    slug: string;
    openingFloatPaisa: string;
    expectedCashPaisa: string;
    countedCashPaisa: string;
    variancePaisa: string;
    openedAt: string;
    closedAt: string | null;
  }>;
}

export async function fetchCashierDashboard(
  outletId?: string,
  signal?: AbortSignal,
): Promise<CashierDashboardData> {
  const res = await httpClient.get<{ data: CashierDashboardData }>(
    "/cashier/dashboard",
    { params: outletId ? { outletId } : undefined, signal },
  );
  return res.data.data;
}

export async function fetchCashierRegister(
  outletId?: string,
  signal?: AbortSignal,
): Promise<CashierRegisterData> {
  const res = await httpClient.get<{ data: CashierRegisterData }>(
    "/cashier/register",
    { params: outletId ? { outletId } : undefined, signal },
  );
  return res.data.data;
}

export async function openCashierShift(input: {
  outletId?: string;
  registerId?: string;
  openingFloatPaisa: string;
}) {
  const res = await httpClient.post("/shifts/open", input);
  return res.data;
}

export async function recordCashierMovement(input: {
  shiftId: string;
  type: "cash_in" | "cash_out" | "safe_drop";
  amountPaisa: string;
  reason: string;
}) {
  const res = await httpClient.post(
    `/shifts/${encodeURIComponent(input.shiftId)}/cash-movements`,
    {
      type: input.type,
      amountPaisa: input.amountPaisa,
      reason: input.reason,
    },
  );
  return res.data;
}

export async function closeCashierShift(input: {
  shiftId: string;
  countedCashPaisa: string;
}) {
  const res = await httpClient.post(
    `/shifts/${encodeURIComponent(input.shiftId)}/close`,
    { countedCashPaisa: input.countedCashPaisa },
  );
  return res.data;
}

export async function downloadCashierShiftDocument(
  format: "pdf" | "xlsx",
  outletId?: string,
): Promise<void> {
  const res = await httpClient.get(`/cashier/export/shift.${format}`, {
    params: outletId ? { outletId } : undefined,
    responseType: "blob",
  });
  const blob = new Blob([res.data]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `brezza-cashier-shift.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
