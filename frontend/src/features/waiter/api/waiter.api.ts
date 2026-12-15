import { httpClient } from "@/lib/api/http-client";

export interface WaiterDashboardData {
  businessDate: string;
  outlet: { outletId: string; name: string; slug: string } | null;
  kpis: {
    totalTables: number;
    occupiedTables: number;
    availableTables: number;
    activeOrders: number;
    preparingTickets: number;
    readyToServe: number;
    servedTicketsToday: number;
  };
  tables: Array<{
    tableId: string;
    slug: string;
    name: string;
    capacity: number;
    status: string;
  }>;
  activeOrders: Array<{
    orderId: string;
    orderNumber: string;
    orderType: string;
    status: string;
    tableId: string | null;
    tableName: string | null;
    totalPaisa: string;
    createdAt: string;
  }>;
  readyToServe: Array<{
    ticketId: string;
    ticketNumber: string;
    station: string;
    orderId: string;
    orderNumber: string;
    tableName: string;
    readyAt: string;
    lines: Array<{
      ticketLineId: string;
      itemName: string;
      quantity: number;
    }>;
  }>;
  alerts: Array<{
    id: string;
    severity: "warning" | "info";
    title: string;
    detail: string;
    targetRoute: string;
  }>;
}

export async function fetchWaiterDashboard(
  outletId?: string,
  signal?: AbortSignal,
): Promise<WaiterDashboardData> {
  const res = await httpClient.get<{ data: WaiterDashboardData }>(
    "/waiter/dashboard",
    { params: outletId ? { outletId } : undefined, signal },
  );
  return res.data.data;
}

export async function markWaiterTicketServed(ticketId: string) {
  const res = await httpClient.post(
    `/waiter/tickets/${encodeURIComponent(ticketId)}/serve`,
  );
  return res.data;
}

export async function requestWaiterOrderBill(orderId: string, note?: string) {
  const res = await httpClient.post(
    `/waiter/orders/${encodeURIComponent(orderId)}/request-bill`,
    note ? { note } : {},
  );
  return res.data;
}
