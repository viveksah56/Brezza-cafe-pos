import { httpClient } from "@/lib/api/http-client";

export type GatewayProvider =
  | "cash"
  | "manual_card"
  | "fonepay"
  | "khalti"
  | "esewa"
  | "nepalpay";

export interface MerchantGatewayConfigItem {
  configId: string;
  tenantId: string;
  outletId: string | null;
  provider: GatewayProvider;
  environment: "sandbox" | "live";
  alias: string;
  isEnabled: boolean;
  isActive: boolean;
  qualificationStatus: string;
  hasSecretsConfigured: boolean;
  secretVersion: number;
  maskedIdentifier: string | null;
  lastTestedAt: string | null;
  lastTestStatus: string | null;
}

export interface OrderBillItem {
  billId: string;
  orderId: string;
  billNumber: string;
  splitType: string;
  totalPaisa: string;
  paidPaisa: string;
  remainingPaisa: string;
  status: "open" | "partial" | "paid" | "voided";
  version: string;
}

export interface PaymentIntentItem {
  intentId: string;
  orderId: string;
  billId: string;
  provider: GatewayProvider;
  environment: "sandbox" | "live";
  requestedPaisa: string;
  status: string;
  externalRef: string | null;
  checkoutUrl: string | null;
  qrPayload: string | null;
  expiresAt: string;
  failureReason: string | null;
}

export interface PaymentRecordItem {
  paymentId: string;
  provider: GatewayProvider;
  evidenceType: string;
  amountPaisa: string;
  tenderedPaisa: string;
  changePaisa: string;
  merchantRef: string;
  providerTxnId: string | null;
  settledAt: string;
}

export async function fetchPaymentConfigs(): Promise<MerchantGatewayConfigItem[]> {
  const res = await httpClient.get<{ data: MerchantGatewayConfigItem[] }>("/payment-configs");
  return res.data.data;
}

export interface PaymentMethodCapabilityItem {
  provider: GatewayProvider;
  capabilities: Record<string, boolean>;
  configured: boolean;
  available: boolean;
  environment: string;
  qualificationStatus: string;
  maskedIdentifier: string | null;
  scope: "outlet_override" | "tenant_default" | "unconfigured";
  circuitState: "CLOSED" | "OPEN" | "HALF_OPEN";
}

export interface PaymentMethodsResponse {
  methods: PaymentMethodCapabilityItem[];
  livePaymentsGloballyEnabled: boolean;
  cashAlwaysAvailable: boolean;
}

export async function fetchPaymentMethods(outletId?: string): Promise<PaymentMethodsResponse> {
  const res = await httpClient.get<{ data: PaymentMethodsResponse }>("/payments/methods", {
    params: outletId ? { outletId } : undefined,
  });
  return res.data.data;
}

export async function upsertPaymentConfig(payload: {
  outletId?: string | null;
  provider: GatewayProvider;
  environment: "sandbox" | "live";
  alias: string;
  publicMetadata?: Record<string, string>;
  secrets?: Record<string, string>;
  identifierToMask?: string;
}) {
  const res = await httpClient.post<{ data: MerchantGatewayConfigItem }>(
    "/payment-configs",
    payload,
  );
  return res.data.data;
}

export async function testPaymentConfig(configId: string) {
  const res = await httpClient.post<{ data: MerchantGatewayConfigItem }>(
    `/payment-configs/${configId}/test`,
  );
  return res.data.data;
}

export async function activatePaymentConfig(configId: string, active: boolean) {
  const res = await httpClient.post<{ data: MerchantGatewayConfigItem }>(
    `/payment-configs/${configId}/activate`,
    { active },
  );
  return res.data.data;
}

export async function removePaymentOutletOverride(configId: string) {
  const res = await httpClient.delete<{
    data: {
      removedConfigId: string;
      provider: GatewayProvider;
      outletId: string;
      restoredToTenantDefault: boolean;
    };
  }>(`/payment-configs/${configId}/override`);
  return res.data.data;
}

export async function fetchOrderBills(orderId: string): Promise<OrderBillItem[]> {
  const res = await httpClient.get<{ data: OrderBillItem[] }>(`/orders/${orderId}/bills`);
  return res.data.data;
}

export type SplitBillPayload =
  | { splitType: "equal"; parts: number }
  | { splitType: "custom"; amountsPaisa: string[] }
  | { splitType: "percentage"; percentagesBps: number[] };

export async function splitOrderBills(
  orderId: string,
  payload: number | SplitBillPayload,
): Promise<OrderBillItem[]> {
  const body: SplitBillPayload =
    typeof payload === "number" ? { splitType: "equal", parts: payload } : payload;
  const res = await httpClient.post<{ data: OrderBillItem[] }>(
    `/orders/${orderId}/bills/split`,
    body,
  );
  return res.data.data;
}

export async function createPaymentIntent(
  billId: string,
  payload: {
    provider: GatewayProvider;
    amountPaisa: string;
    tenderedPaisa?: string;
    manualRef?: string;
    returnUrl?: string;
  },
  idempotencyKey: string,
) {
  const res = await httpClient.post<{
    data: {
      replayed: boolean;
      intent: PaymentIntentItem;
      payment: PaymentRecordItem | null;
    };
  }>(`/bills/${billId}/payment-intents`, payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return res.data.data;
}

export async function verifyPaymentIntent(intentId: string) {
  const res = await httpClient.post<{
    data: { intent: PaymentIntentItem; payment: PaymentRecordItem | null };
  }>(`/payment-intents/${intentId}/verify`, {});
  return res.data.data;
}

export interface OrderCheckoutLineItem {
  itemNameSnapshot?: string;
  name?: string;
  variantNameSnapshot?: string | null;
  quantity?: number;
  qty?: number;
  lineTotalPaisa?: string;
  priceNpr?: number;
  modifiers?: Array<string | { titleSnapshot: string; priceDeltaPaisa: string; quantity: number }>;
}

export interface OrderCheckoutSummary {
  orderId: string;
  orderNumber?: string;
  orderType?: string;
  paymentStatus: string;
  items?: OrderCheckoutLineItem[];
  subtotalPaisa?: string;
  discountPaisa?: string;
  discountPercent?: number;
  serviceChargePaisa?: string;
  vatPaisa?: string;
  totalPaisa: string;
  reservedPaisa?: string;
  bills: OrderBillItem[];
  intents: PaymentIntentItem[];
  payments: PaymentRecordItem[];
}

export async function fetchOrderPayments(orderId: string): Promise<OrderCheckoutSummary> {
  const res = await httpClient.get<{ data: OrderCheckoutSummary }>(
    `/orders/${orderId}/payments`,
  );
  return res.data.data;
}

export async function requestRefund(
  paymentId: string,
  payload: { amountPaisa: string; reason: string },
  idempotencyKey: string,
) {
  const res = await httpClient.post<{ data: unknown }>(
    `/payments/${paymentId}/refunds`,
    payload,
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
  return res.data.data;
}

export async function approveRefund(
  refundId: string,
  payload: { decision: "approve" | "reject"; managerPin?: string; reason?: string },
) {
  const res = await httpClient.post<{ data: unknown }>(
    `/refunds/${refundId}/approve`,
    payload,
  );
  return res.data.data;
}

export async function fetchReconciliationRuns(outletId?: string) {
  const res = await httpClient.get<{ data: Array<{
    runId: string;
    provider: string;
    environment: string;
    businessDate: string;
    grossPaisa: string;
    refundPaisa: string;
    netPaisa: string;
    discrepancyCount: number;
  }> }>("/reconciliation/runs", { params: outletId ? { outletId } : undefined });
  return res.data.data;
}


export interface PaymentWorkspaceSummary {
  confirmedCollectionsPaisa: string;
  confirmedCount: number;
  cashCollectionsPaisa: string;
  cashCount: number;
  providerVerifiedCollectionsPaisa: string;
  providerVerifiedCount: number;
  manualCollectionsPaisa: string;
  manualCount: number;
  pendingPaisa: string;
  pendingCount: number;
  unknownPaisa: string;
  unknownCount: number;
  refundedPaisa: string;
  refundedCount: number;
  pendingRefundsCount: number;
  discrepancyCount: number;
  reconciliationRunsCount: number;
}

export interface PaymentTransactionItem {
  paymentId: string;
  intentId: string;
  orderId: string;
  orderNumber: string;
  orderType: string;
  billId: string;
  billNumber: string;
  billStatus: string;
  outletId: string;
  outletName: string;
  provider: GatewayProvider;
  environment: "sandbox" | "live";
  evidenceType: string;
  amountPaisa: string;
  tenderedPaisa: string;
  changePaisa: string;
  refundablePaisa: string;
  merchantRef: string;
  providerTxnId: string | null;
  settledAt: string;
  refunds: Array<{
    refundId: string;
    amountPaisa: string;
    status: string;
    reason: string;
    createdAt: string;
    completedAt: string | null;
  }>;
}

export interface PaginatedPaymentTransactions {
  items: PaymentTransactionItem[];
  meta: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface PendingPaymentIntentItem {
  intentId: string;
  orderId: string;
  orderNumber: string;
  billId: string;
  billNumber: string;
  outletId: string;
  outletName: string;
  provider: GatewayProvider;
  environment: "sandbox" | "live";
  requestedPaisa: string;
  status: string;
  externalRef: string | null;
  providerTxnId: string | null;
  failureCode: string | null;
  failureReason: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  safeToFallback: boolean;
  uncertainStatus: boolean;
}

export interface PaymentRefundListItem {
  refundId: string;
  orderId: string;
  orderNumber: string;
  outletId: string;
  outletName: string;
  paymentId: string;
  provider: GatewayProvider;
  merchantRef: string;
  originalAmountPaisa: string;
  amountPaisa: string;
  reason: string;
  status: string;
  failureReason: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface PaymentHealthSnapshot {
  livePaymentsGloballyEnabled: boolean;
  methods: Array<{
    provider: GatewayProvider;
    configured: boolean;
    available: boolean;
    environment: string;
    qualificationStatus: string;
    circuitState: "CLOSED" | "OPEN" | "HALF_OPEN";
  }>;
}

export async function fetchPaymentWorkspaceSummary(params?: {
  outletId?: string;
  provider?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<PaymentWorkspaceSummary> {
  const res = await httpClient.get<{ data: PaymentWorkspaceSummary }>(
    "/payments/workspace/summary",
    { params },
  );
  return res.data.data;
}

export async function fetchPaymentTransactions(params: {
  outletId?: string;
  provider?: string;
  evidenceType?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
  sortBy?: "settledAt" | "amountPaisa";
  sortDir?: "asc" | "desc";
}): Promise<PaginatedPaymentTransactions> {
  const res = await httpClient.get<{ data: PaginatedPaymentTransactions }>(
    "/payments/transactions",
    { params },
  );
  return res.data.data;
}

export async function fetchPendingPaymentIntents(
  outletId?: string,
): Promise<PendingPaymentIntentItem[]> {
  const res = await httpClient.get<{ data: PendingPaymentIntentItem[] }>(
    "/payments/pending",
    { params: outletId ? { outletId } : undefined },
  );
  return res.data.data;
}

export async function fetchPaymentRefunds(
  outletId?: string,
): Promise<PaymentRefundListItem[]> {
  const res = await httpClient.get<{ data: PaymentRefundListItem[] }>(
    "/payments/refunds",
    { params: outletId ? { outletId } : undefined },
  );
  return res.data.data;
}

export async function cancelPaymentIntent(intentId: string) {
  const res = await httpClient.post<{ data: PaymentIntentItem }>(
    `/payment-intents/${intentId}/cancel`,
    {},
  );
  return res.data.data;
}

export async function fetchPaymentHealth(): Promise<PaymentHealthSnapshot> {
  const res = await httpClient.get<{ data: PaymentHealthSnapshot }>("/payments/health");
  return res.data.data;
}


export interface PaymentUatGatewayRow {
  provider: GatewayProvider;
  contractVersion: string;
  mockStatus: "MOCK_VERIFIED" | "NOT_VERIFIED";
  sandboxStatus: "SANDBOX_VERIFIED" | "EXTERNAL_BLOCKER" | "NOT_VERIFIED";
  productionStatus: "PRODUCTION_AUTHORIZED" | "NOT_VERIFIED";
  sandboxEndpoint: string;
  mockTestsPassed: number;
  blocker: string | null;
}

export interface PaymentUatStatusResponse {
  generatedAt: string;
  suiteSummary: {
    unitAndContractPassed: number;
    unitAndContractFailed: number;
    phase3IntegrationPassed: number;
  };
  gateways: PaymentUatGatewayRow[];
}

export async function fetchPaymentUatStatus(): Promise<PaymentUatStatusResponse> {
  const res = await httpClient.get<{ data: PaymentUatStatusResponse }>("/payments/uat/status");
  return res.data.data;
}


export interface PaymentOperationsAlert {
  dedupeKey: string;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
  count: number;
  recommendedAction: string;
}

export interface PaymentOperationsTelemetry {
  generatedAt: string;
  workerStatus: string;
  verificationBacklogCount: number;
  slaBreachedUnknownCount: number;
  pendingRefundReservationsCount: number;
  pendingRefundReservationsPaisa: string;
  openDiscrepanciesCount: number;
  queuedJobsCount: number;
  deadLetterJobsCount: number;
  openCircuitsCount: number;
  deduplicatedAlerts: PaymentOperationsAlert[];
}

export async function fetchPaymentOperationsTelemetry(): Promise<PaymentOperationsTelemetry> {
  const res = await httpClient.get<{ data: PaymentOperationsTelemetry }>(
    "/payments/operations",
  );
  return res.data.data;
}

export async function triggerPaymentRecoverySweep() {
  const res = await httpClient.post<{
    data: {
      scanned: number;
      escalated: number;
      retainedUnknown: number;
      executedAt: string;
    };
  }>("/payments/operations/recovery-sweep", {});
  return res.data.data;
}
