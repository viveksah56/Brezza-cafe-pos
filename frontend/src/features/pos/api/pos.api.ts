import { httpClient } from "@/lib/api/http-client";
import type { CanonicalRole, PlanCapabilities } from "@/context";

export type DashboardDateRange = "today" | "yesterday" | "7d" | "30d";

export interface PosDashboardData {
  role: CanonicalRole;
  dateRange?: DashboardDateRange;
  tenant: {
    slug: string;
    name: string;
    planId: string;
    status: string;
    trialEndsAt: string | null;
    subscriptionEndsAt: string | null;
  } | null;
  capabilities: PlanCapabilities;
  outlets: Array<{ slug: string; name: string; address: string | null }>;
  staffCount: number;
  metrics: {
    totalSalesNpr: number;
    ordersCount: number;
    openOrdersCount: number;
    averageBillNpr: number;
    cashInDrawerNpr: number;
    exceptionsCount: number;
    openAlertsCount: number;
    lowStockCount?: number;
    outstandingUdharoNpr?: number;
  };
  activeShift: {
    slug: string;
    openingFloat: number;
    openedAt: string;
  } | null;
  paymentSplit: Array<{ method: string; amountNpr: number }>;
  topItems: Array<{ name: string; qty: number; revenueNpr: number }>;
  recentOrders?: Array<{
    slug: string;
    orderNumber: string;
    outletName: string;
    orderType: string;
    status: string;
    totalNpr: number;
    paymentMethod: string | null;
    createdAt: string;
  }>;
  recentAudits: Array<{
    slug: string;
    action: string;
    severity: string;
    reason: string | null;
    createdAt: string;
    actor: { name: string; role: string } | null;
  }>;
}

export interface PosOrderItem {
  orderItemId?: string;
  menuItemId?: string | null;
  variantId?: string | null;
  itemNameSnapshot?: string;
  variantNameSnapshot?: string | null;
  name?: string;
  qty?: number;
  quantity?: number;
  unitPricePaisa?: string;
  lineTotalPaisa?: string;
  priceNpr?: number;
  modifiers?: Array<
    string | { titleSnapshot: string; priceDeltaPaisa: string; quantity: number }
  >;
}

export interface PosOrder {
  orderId?: string;
  slug: string;
  orderNumber: string;
  orderType: "dine_in" | "takeaway" | "delivery";
  status: "open" | "preparing" | "ready" | "paid" | "voided" | "refunded";
  lifecycleStatus?: "draft" | "held" | "confirmed" | "completed" | "cancelled" | "voided";
  fulfillmentStatus?: "queued" | "preparing" | "ready" | "served";
  paymentStatus?: "unpaid" | "paid" | "refunded";
  items: PosOrderItem[];
  subtotalPaisa?: string;
  discountPaisa?: string;
  serviceChargePaisa?: string;
  vatPaisa?: string;
  totalPaisa?: string;
  subtotalNpr?: number;
  discountNpr?: number;
  discountPercent: number;
  vatNpr?: number;
  totalNpr: number;
  paymentMethod: string | null;
  paidAt: string | null;
  refundReason: string | null;
  version?: string;
  createdAt: string;
  table: { slug: string; name: string } | null;
  createdBy: { slug: string; name: string } | null;
}

export interface QuoteItemPayload {
  itemId: string;
  variantId?: string | null;
  quantity: number;
  expectedCatalogVersion?: string;
  modifiers?: Array<{ modifierId: string; quantity?: number }>;
}

export interface OrderQuoteResponse {
  quoteId: string;
  outletId: string;
  expiresAt: string;
  catalogVersionHash: string;
  pricing: {
    currency: "NPR";
    policyVersion: string;
    taxMode: "exclusive" | "inclusive";
    vatBp: number;
    serviceChargeBp: number;
    subtotalPaisa: string;
    discountPaisa: string;
    serviceChargePaisa: string;
    taxableBasePaisa: string;
    vatPaisa: string;
    roundingPaisa: string;
    totalPaisa: string;
  };
}

export interface KdsTicket {
  slug: string;
  orderNumber: string;
  orderType: string;
  status: "open" | "preparing" | "ready";
  items: PosOrderItem[];
  createdAt: string;
  table: { name: string } | null;
}

export interface CafeTableItem {
  slug: string;
  name: string;
  capacity: number;
  status: "available" | "occupied" | "reserved";
  orders: Array<{
    slug: string;
    orderNumber: string;
    totalNpr: number;
    status: string;
  }>;
}

export async function fetchPosDashboard(
  params?: string | { outletSlug?: string; dateRange?: DashboardDateRange },
) {
  const queryParams =
    typeof params === "string"
      ? { outletSlug: params }
      : params
        ? {
            ...(params.outletSlug && params.outletSlug !== "all"
              ? { outletSlug: params.outletSlug }
              : {}),
            ...(params.dateRange ? { dateRange: params.dateRange } : {}),
          }
        : undefined;
  const res = await httpClient.get<{
    success: boolean;
    data: PosDashboardData;
  }>("/dashboard", {
    params: queryParams,
  });
  return res.data.data;
}

export async function fetchPosOrders(outletSlug?: string): Promise<PosOrder[]> {
  const res = await httpClient.get<{
    success: boolean;
    data: PosOrder[] | { items: PosOrder[]; meta: unknown };
  }>("/pos/orders", { params: outletSlug ? { outletSlug } : undefined });
  const payload = res.data.data;
  return Array.isArray(payload) ? payload : payload.items;
}

export async function fetchPosOrderDetail(
  orderIdOrSlug: string,
  signal?: AbortSignal,
): Promise<PosOrder> {
  const res = await httpClient.get<{
    success: boolean;
    data: PosOrder;
  }>(`/pos/orders/${encodeURIComponent(orderIdOrSlug)}`, { signal });
  return res.data.data;
}

export async function requestOrderQuote(payload: {
  outletId?: string;
  items: QuoteItemPayload[];
  discountPercent?: number;
  managerPin?: string;
}): Promise<OrderQuoteResponse> {
  const res = await httpClient.post<{
    success: boolean;
    data: OrderQuoteResponse;
  }>("/pos/orders/quote", payload);
  return res.data.data;
}

export async function createPosOrder(
  payload: {
    outletId?: string;
    outletSlug?: string;
    tableId?: string | null;
    tableSlug?: string;
    clientUuid?: string;
    orderType: "dine_in" | "takeaway" | "delivery";
    mode?: "draft" | "held" | "confirmed";
    items: QuoteItemPayload[];
    expectedQuoteId?: string;
    discountPercent: number;
    managerPin?: string;
    reason?: string;
  },
  idempotencyKey?: string,
) {
  const res = await httpClient.post<{
    success: boolean;
    data: PosOrder;
  }>(
    "/pos/orders",
    payload,
    idempotencyKey
      ? { headers: { "Idempotency-Key": idempotencyKey } }
      : undefined,
  );
  return res.data.data;
}

export async function holdPosOrder(orderId: string, expectedVersion?: string) {
  const res = await httpClient.post<{ success: boolean; data: PosOrder }>(
    `/pos/orders/${orderId}/hold`,
    expectedVersion ? { expectedVersion } : {},
  );
  return res.data.data;
}

export async function resumePosOrder(orderId: string, expectedVersion?: string) {
  const res = await httpClient.post<{ success: boolean; data: PosOrder }>(
    `/pos/orders/${orderId}/resume`,
    expectedVersion ? { expectedVersion } : {},
  );
  return res.data.data;
}

export async function confirmPosOrder(orderId: string, expectedVersion?: string) {
  const res = await httpClient.post<{ success: boolean; data: PosOrder }>(
    `/pos/orders/${orderId}/confirm`,
    expectedVersion ? { expectedVersion } : {},
  );
  return res.data.data;
}

export async function cancelPosOrder(
  orderId: string,
  payload: { reason?: string; expectedVersion?: string },
) {
  const res = await httpClient.post<{ success: boolean; data: PosOrder }>(
    `/pos/orders/${orderId}/cancel`,
    payload,
  );
  return res.data.data;
}

export async function payPosOrder(
  slug: string,
  paymentMethod: "cash" | "fonepay" | "card" | "esewa" | "khalti",
) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/pos/orders/${slug}/pay`,
    { paymentMethod },
  );
  return res.data.data;
}

export async function voidPosOrder(
  slug: string,
  payload: { reason: string; managerPin?: string },
) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/pos/orders/${slug}/void`,
    payload,
  );
  return res.data.data;
}

export async function refundPosOrder(slug: string, reason: string) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/pos/orders/${slug}/refund`,
    { reason },
  );
  return res.data.data;
}

export async function fetchKdsQueue(outletSlug?: string) {
  const res = await httpClient.get<{ success: boolean; data: KdsTicket[] }>(
    "/pos/kds",
    { params: outletSlug ? { outletSlug } : undefined },
  );
  return res.data.data;
}

export async function updateKdsStatus(
  slug: string,
  status: "open" | "preparing" | "ready",
) {
  const res = await httpClient.patch<{ success: boolean; data: unknown }>(
    `/pos/kds/${slug}/status`,
    { status },
  );
  return res.data.data;
}

export async function fetchTables(outletSlug?: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: CafeTableItem[];
  }>("/pos/tables", { params: outletSlug ? { outletSlug } : undefined });
  return res.data.data;
}

export async function createTable(payload: {
  outletSlug?: string;
  name: string;
  capacity: number;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: CafeTableItem;
  }>("/pos/tables", payload);
  return res.data.data;
}

export async function fetchActiveShift(outletSlug?: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: { slug: string; openingFloat: number; openedAt: string } | null;
  }>("/pos/shift", { params: outletSlug ? { outletSlug } : undefined });
  return res.data.data;
}

export async function openShift(payload: {
  outletSlug?: string;
  openingFloat: number;
}) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    "/pos/shift/open",
    payload,
  );
  return res.data.data;
}

export async function closeShift(countedCash: number) {
  const res = await httpClient.post<{
    success: boolean;
    data: { expectedCash: number; countedCash: number; varianceNpr: number };
  }>("/pos/shift/close", { countedCash });
  return res.data.data;
}
