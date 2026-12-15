import { httpClient } from "@/lib/api/http-client";
import { downloadBlobResponse } from "@/lib/documents/download-file";

export interface SalesReportData {
  orderCount: number;
  settledOrderCount: number;
  grossSalesPaisa: string;
  totalDiscountPaisa: string;
  totalServiceChargePaisa: string;
  totalVatPaisa: string;
}

export interface PaymentsReportData {
  totalCollectedPaisa: string;
  totalRefundedPaisa: string;
  netCollectedPaisa: string;
  byProvider: Array<{ provider: string; amountPaisa: string }>;
}

export interface ShiftReportRow {
  shiftId: string;
  slug: string;
  operatorName: string;
  openingFloatPaisa: string;
  expectedCashPaisa: string | null;
  countedCashPaisa: string | null;
  variancePaisa: string | null;
  openedAt: string;
  closedAt: string | null;
}

export interface OrderReceiptData {
  receiptId: string;
  receiptNumber: string;
  isPartial: boolean;
  reprintCount: number;
  createdAt: string;
  snapshot: {
    businessName: string;
    outletName: string;
    outletAddress: string | null;
    orderNumber: string;
    receiptType: string;
    fiscalDisclaimer: string;
    issuedAtAd: string;
    subtotalPaisa: string;
    discountPaisa: string;
    serviceChargePaisa: string;
    vatPaisa: string;
    totalPaisa: string;
    paidPaisa: string;
    items: Array<{
      name: string;
      variant: string | null;
      quantity: number;
      unitPricePaisa: string;
      lineTotalPaisa: string;
      modifiers: string[];
    }>;
    payments: Array<{
      provider: string;
      amountPaisa: string;
      tenderedPaisa: string;
      changePaisa: string;
    }>;
  };
}

export async function fetchSalesReport(outletId?: string): Promise<SalesReportData> {
  const res = await httpClient.get<{ data: SalesReportData }>("/reports/sales", {
    params: outletId ? { outletId } : undefined,
  });
  return res.data.data;
}

export async function fetchPaymentsReport(outletId?: string): Promise<PaymentsReportData> {
  const res = await httpClient.get<{ data: PaymentsReportData }>("/reports/payments", {
    params: outletId ? { outletId } : undefined,
  });
  return res.data.data;
}

export async function fetchShiftsReport(outletId?: string): Promise<ShiftReportRow[]> {
  const res = await httpClient.get<{ data: ShiftReportRow[] }>("/reports/shifts", {
    params: outletId ? { outletId } : undefined,
  });
  return res.data.data;
}

export async function fetchOrderReceipt(orderId: string): Promise<OrderReceiptData> {
  const res = await httpClient.get<{ data: OrderReceiptData }>(`/orders/${orderId}/receipt`);
  return res.data.data;
}

export async function reprintReceipt(
  receiptId: string,
  format: "thermal_58mm" | "thermal_80mm" | "a4_pdf" = "thermal_80mm",
) {
  const res = await httpClient.post<{ data: OrderReceiptData }>(
    `/receipts/${receiptId}/reprint`,
    { format },
  );
  return res.data.data;
}

export async function downloadOperationsReport(
  format: "pdf" | "xlsx",
  outletId?: string,
) {
  const res = await httpClient.get<Blob>("/reports/export", {
    params: { format, ...(outletId ? { outletId } : {}) },
    responseType: "blob",
  });
  await downloadBlobResponse(res, `Brezza-Operations-Report.${format}`);
}

export async function downloadOrderReceiptPdf(
  orderId: string,
  paperSize: "A4" | "A5" | "58mm" | "80mm" = "A4",
) {
  const res = await httpClient.get<Blob>(`/orders/${orderId}/document`, {
    params: { format: "pdf", paperSize },
    responseType: "blob",
  });
  await downloadBlobResponse(res, `Order-${orderId}-${paperSize}.pdf`);
}
