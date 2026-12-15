import { httpClient } from "@/lib/api/http-client";

export interface TenantSubscriptionInfo {
  subscriptionId: string;
  status: string;
  manualSecurityHold: boolean;
  planCode: string;
  planName: string;
  planVersionId: string;
  versionNumber: number;
  periodStart: string;
  periodEnd: string;
  trialEndsAt: string | null;
  graceEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
  auditWindowDays: number;
  basePricePaisa: string;
  outletUnitPricePaisa: string;
  includedOutlets: number;
  quotas: {
    outlets: { used: number; limit: number | null };
    staff: { used: number; limit: number | null };
  };
  features: Record<string, { enabled: boolean; reason?: string }>;
}

export interface PlanChangeQuote {
  fromPlanVersionId: string;
  toPlanVersionId: string;
  toPlanName: string;
  changeKind: "upgrade" | "downgrade";
  timing: "immediate" | "period_end";
  billableOutlets: number;
  creditPaisa: string;
  debitPaisa: string;
  netPayablePaisa: string;
  effectiveAt: string;
  expiresAt: string;
}

export async function fetchTenantSubscription() {
  const res = await httpClient.get<{ success: boolean; data: TenantSubscriptionInfo }>(
    "/subscription",
  );
  return res.data.data;
}

export async function quotePlanChange(payload: {
  toPlanVersionId: string;
  timing?: "immediate" | "period_end";
}) {
  const res = await httpClient.post<{ success: boolean; data: PlanChangeQuote }>(
    "/subscription/change/quote",
    payload,
  );
  return res.data.data;
}

export async function applyPlanChange(payload: {
  toPlanVersionId: string;
  timing: "immediate" | "period_end";
  idempotencyKey: string;
  reason?: string;
}) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    "/subscription/change",
    payload,
  );
  return res.data.data;
}

export async function fetchTenantInvoices() {
  const res = await httpClient.get<{ success: boolean; data: unknown[] }>(
    "/subscription/invoices",
  );
  return res.data.data;
}
