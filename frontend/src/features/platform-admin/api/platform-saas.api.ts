import { httpClient } from "@/lib/api/http-client";
import type { ListQueryParams, PaginationMeta } from "@/lib/pagination";

export interface PlatformVersionedPlanFeature {
  featureKey: string;
  value: boolean | number | string;
  isUnlimited: boolean;
}

export interface PlatformPlanVersion {
  versionId: string;
  versionNumber: number;
  status: "draft" | "published" | "archived";
  billingInterval: "monthly" | "yearly";
  pricingBasis: "flat_plus_outlet" | "per_outlet";
  basePricePaisa: string;
  outletUnitPricePaisa: string;
  includedOutlets: number;
  maxOutlets: number | null;
  maxStaff: number | null;
  trialDays: number;
  graceDays: number;
  auditWindowDays: number;
  publishedAt: string | null;
  features: PlatformVersionedPlanFeature[];
}

export interface PlatformVersionedPlan {
  planId: string;
  code: string;
  name: string;
  description: string | null;
  visibility: "public" | "private";
  isArchived: boolean;
  displayOrder: number;
  versions: PlatformPlanVersion[];
}

export interface PlatformFeatureDefinition {
  featureKey: string;
  name: string;
  category: string;
  description: string;
  valueType: string;
  defaultValue: unknown;
  isImplemented?: boolean;
  dependsOn?: string[];
}

export interface PlatformSubscriptionRow {
  subscriptionId: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  planCode: string;
  planName: string;
  versionNumber: number;
  status: string;
  manualSecurityHold: boolean;
  periodStart: string;
  periodEnd: string;
  basePricePaisa: string;
}

export interface PlatformBillingInvoice {
  invoiceId: string;
  invoiceNumber: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  kind: string;
  status: string;
  totalPaisa: string;
  paidPaisa: string;
  dueAt: string;
  issuedAt: string;
}

export interface PlatformSubscriptionAnalytics {
  totalSubscriptions: number;
  activeCount: number;
  trialingCount: number;
  pastDueCount: number;
  suspendedCount: number;
  mrrPaisa: string;
  collectedRevenuePaisa: string;
  outstandingInvoicesPaisa: string;
}

export interface PlatformSupportGrant {
  grantId: string;
  tenantId: string;
  tenantName: string;
  actorId: string | null;
  scope: "read_only" | "diagnostics";
  reason: string;
  ticketRef: string | null;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export function formatPaisaAsNpr(paisa: string | number | bigint): string {
  const npr = Number(paisa) / 100;
  return `NPR ${npr.toLocaleString("en-NP", {
    minimumFractionDigits: npr % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function fetchPlatformVersionedPlans(): Promise<
  PlatformVersionedPlan[]
> {
  const res = await httpClient.get<{ data: PlatformVersionedPlan[] }>(
    "/platform/plans",
  );
  return res.data.data;
}

export async function createPlatformPlanDraft(body: {
  code: string;
  name: string;
  description?: string;
  visibility: "public" | "private";
  displayOrder: number;
  billingInterval: "monthly" | "yearly";
  pricingBasis: "flat_plus_outlet" | "per_outlet";
  basePricePaisa: string;
  outletUnitPricePaisa: string;
  includedOutlets: number;
  maxOutlets?: number | null;
  maxStaff?: number | null;
  trialDays: number;
  graceDays: number;
  auditWindowDays: number;
  features: PlatformVersionedPlanFeature[];
}) {
  const res = await httpClient.post<{ data: unknown }>(
    "/platform/plans",
    body,
  );
  return res.data.data;
}

export async function publishPlatformPlanVersion(versionId: string) {
  const res = await httpClient.post<{ data: unknown }>(
    `/platform/plans/${encodeURIComponent(versionId)}/publish`,
  );
  return res.data.data;
}

export async function clonePlatformPlanVersion(planId: string) {
  const res = await httpClient.post<{ data: unknown }>(
    `/platform/plans/${encodeURIComponent(planId)}/clone`,
  );
  return res.data.data;
}

export async function archivePlatformPlan(planId: string) {
  const res = await httpClient.post<{ data: unknown }>(
    `/platform/plans/${encodeURIComponent(planId)}/archive`,
  );
  return res.data.data;
}

export async function fetchPlatformRegisteredFeatures(): Promise<
  PlatformFeatureDefinition[]
> {
  const res = await httpClient.get<{ data: PlatformFeatureDefinition[] }>(
    "/platform/features",
  );
  return res.data.data;
}

export async function fetchPlatformSubscriptions(): Promise<
  PlatformSubscriptionRow[]
> {
  const res = await httpClient.get<{ data: PlatformSubscriptionRow[] }>(
    "/platform/subscriptions",
  );
  return res.data.data;
}

export async function suspendPlatformSubscription(
  subscriptionId: string,
  reason: string,
) {
  const res = await httpClient.post<{ data: unknown }>(
    `/platform/subscriptions/${encodeURIComponent(subscriptionId)}/suspend`,
    { reason },
  );
  return res.data.data;
}

export async function reactivatePlatformSubscription(
  subscriptionId: string,
  reason: string,
) {
  const res = await httpClient.post<{ data: unknown }>(
    `/platform/subscriptions/${encodeURIComponent(subscriptionId)}/reactivate`,
    { reason },
  );
  return res.data.data;
}

export async function fetchPlatformBillingInvoicesPage(
  params?: ListQueryParams<"issuedAt" | "dueAt" | "totalPaisa" | "status"> & {
    status?: string;
  },
  signal?: AbortSignal,
): Promise<{ items: PlatformBillingInvoice[]; pagination: PaginationMeta }> {
  const res = await httpClient.get<{
    data: PlatformBillingInvoice[];
    meta?: { pagination?: PaginationMeta };
  }>("/platform/billing/invoices", {
    signal,
    params: {
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.pageSize ? { pageSize: params.pageSize } : {}),
      ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
      ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
      ...(params?.status && params.status !== "all"
        ? { status: params.status }
        : {}),
      ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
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

export async function fetchPlatformBillingInvoices(): Promise<
  PlatformBillingInvoice[]
> {
  const page = await fetchPlatformBillingInvoicesPage({ page: 1, pageSize: 50 });
  return page.items;
}

export interface PlatformBillingInvoiceLine {
  lineId: string;
  description: string;
  quantity: number;
  unitPricePaisa: string;
  amountPaisa: string;
  isCredit: boolean;
}

export interface PlatformBillingPaymentReceipt {
  billingPaymentId: string;
  method: string;
  amountPaisa: string;
  referenceNo: string | null;
  status: string;
  verifiedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface PlatformBillingInvoiceDetail {
  invoiceId: string;
  invoiceNumber: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  planName: string;
  planCode: string;
  versionNumber: number;
  billingCycle: string;
  periodKey: string;
  kind: string;
  status: string;
  currency: string;
  subtotalPaisa: string;
  creditPaisa: string;
  taxPaisa: string;
  totalPaisa: string;
  paidPaisa: string;
  dueAt: string;
  issuedAt: string;
  paidAt: string | null;
  lines: PlatformBillingInvoiceLine[];
  payments: PlatformBillingPaymentReceipt[];
}

export async function fetchPlatformBillingInvoiceDetail(
  invoiceId: string,
  signal?: AbortSignal,
): Promise<PlatformBillingInvoiceDetail> {
  const res = await httpClient.get<{ data: PlatformBillingInvoiceDetail }>(
    `/platform/billing/invoices/${encodeURIComponent(invoiceId)}`,
    { signal },
  );
  return res.data.data;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadPlatformInvoicePdf(
  invoiceId: string,
  invoiceNumber: string,
) {
  const res = await httpClient.get<Blob>(
    `/platform/billing/invoices/${encodeURIComponent(invoiceId)}/receipt.pdf`,
    { responseType: "blob" },
  );
  triggerBlobDownload(res.data, `${invoiceNumber}-receipt.pdf`);
}

export async function downloadPlatformInvoiceExcel(
  invoiceId: string,
  invoiceNumber: string,
) {
  const res = await httpClient.get<Blob>(
    `/platform/billing/invoices/${encodeURIComponent(invoiceId)}/report.xlsx`,
    { responseType: "blob" },
  );
  triggerBlobDownload(res.data, `${invoiceNumber}-report.xlsx`);
}

export async function downloadPlatformInvoicesReport(
  format: "xlsx" | "pdf",
  params?: { ids?: string[]; search?: string; status?: string },
) {
  const res = await httpClient.get<Blob>(
    `/platform/billing/invoices/export.${format}`,
    {
      params: {
        ...(params?.ids && params.ids.length > 0
          ? { ids: params.ids.join(",") }
          : {}),
        ...(params?.search ? { search: params.search } : {}),
        ...(params?.status ? { status: params.status } : {}),
      },
      responseType: "blob",
    },
  );
  triggerBlobDownload(res.data, `saas-invoices-report.${format}`);
}

export async function verifyPlatformInvoicePayment(
  invoiceId: string,
  body: {
    method: "bank_transfer" | "cash" | "fonepay" | "khalti" | "esewa";
    amountPaisa: string;
    referenceNo: string;
    idempotencyKey: string;
    notes?: string;
  },
) {
  const res = await httpClient.post<{ data: unknown }>(
    `/platform/billing/invoices/${encodeURIComponent(invoiceId)}/verify-payment`,
    body,
  );
  return res.data.data;
}

export async function fetchPlatformSubscriptionAnalytics(): Promise<PlatformSubscriptionAnalytics> {
  const res = await httpClient.get<{ data: PlatformSubscriptionAnalytics }>(
    "/platform/analytics/subscriptions",
  );
  return res.data.data;
}

export async function fetchPlatformSupportGrants(
  tenantId?: string,
): Promise<PlatformSupportGrant[]> {
  const res = await httpClient.get<{ data: PlatformSupportGrant[] }>(
    "/platform/support/grants",
    { params: tenantId ? { tenantId } : undefined },
  );
  return res.data.data;
}

export async function createPlatformSupportGrant(body: {
  tenantId: string;
  scope: "read_only" | "diagnostics";
  reason: string;
  ticketRef?: string;
  durationMinutes: number;
}) {
  const res = await httpClient.post<{ data: PlatformSupportGrant }>(
    "/platform/support/grants",
    body,
  );
  return res.data.data;
}

export async function revokePlatformSupportGrant(grantId: string) {
  const res = await httpClient.post<{ data: unknown }>(
    `/platform/support/grants/${encodeURIComponent(grantId)}/revoke`,
  );
  return res.data.data;
}

export interface PlatformPromotionRecord {
  id: string;
  code: string;
  discountType: "percentage_bps" | "fixed_paisa";
  value: number;
  billingInterval: "all" | "monthly" | "yearly";
  maxRedemptions: number | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export async function fetchPlatformPromotions(): Promise<
  PlatformPromotionRecord[]
> {
  const res = await httpClient.get<{ data: PlatformPromotionRecord[] }>(
    "/admin/promotions",
  );
  return res.data.data;
}

export async function createPlatformPromotion(body: {
  code: string;
  discountType: "percentage_bps" | "fixed_paisa";
  value: number;
  billingInterval: "all" | "monthly" | "yearly";
  maxRedemptions?: number | null;
}): Promise<PlatformPromotionRecord> {
  const res = await httpClient.post<{ data: PlatformPromotionRecord }>(
    "/admin/promotions",
    body,
  );
  return res.data.data;
}

export async function togglePlatformPromotion(
  id: string,
  isActive: boolean,
): Promise<PlatformPromotionRecord> {
  const res = await httpClient.patch<{ data: PlatformPromotionRecord }>(
    `/admin/promotions/${encodeURIComponent(id)}/toggle`,
    { isActive },
  );
  return res.data.data;
}

export interface PlatformAnnouncementRecord {
  id: string;
  title: string;
  message: string;
  audience: "all" | "trial" | "active" | "past_due";
  severity: "info" | "warning" | "maintenance";
  status: "draft" | "published";
  expiresAt: string | null;
  createdAt: string;
  publishedAt: string | null;
}

export async function fetchPlatformAnnouncements(): Promise<
  PlatformAnnouncementRecord[]
> {
  const res = await httpClient.get<{ data: PlatformAnnouncementRecord[] }>(
    "/admin/announcements",
  );
  return res.data.data;
}

export async function createPlatformAnnouncement(body: {
  title: string;
  message: string;
  audience: "all" | "trial" | "active" | "past_due";
  severity: "info" | "warning" | "maintenance";
}): Promise<PlatformAnnouncementRecord> {
  const res = await httpClient.post<{ data: PlatformAnnouncementRecord }>(
    "/admin/announcements",
    body,
  );
  return res.data.data;
}

export async function publishPlatformAnnouncement(
  id: string,
): Promise<PlatformAnnouncementRecord> {
  const res = await httpClient.patch<{ data: PlatformAnnouncementRecord }>(
    `/admin/announcements/${encodeURIComponent(id)}/publish`,
  );
  return res.data.data;
}

export interface PlatformEmailTemplate {
  key: string;
  name: string;
  subject: string;
  enabled: boolean;
}

export interface PlatformEmailConfigPublic {
  provider: "none" | "smtp" | "google_smtp" | "mailtrap";
  host: string;
  port: number;
  fromName: string;
  fromEmail: string;
  username: string;
  hasSecret: boolean;
  templates: PlatformEmailTemplate[];
}

export async function fetchPlatformEmailConfig(): Promise<PlatformEmailConfigPublic> {
  const res = await httpClient.get<{ data: PlatformEmailConfigPublic }>(
    "/admin/email-config",
  );
  return res.data.data;
}

export async function updatePlatformEmailConfig(body: {
  provider: "none" | "smtp" | "google_smtp" | "mailtrap";
  host: string;
  port: number;
  fromName: string;
  fromEmail: string;
  username: string;
  secret?: string;
  templates?: PlatformEmailTemplate[];
}): Promise<PlatformEmailConfigPublic> {
  const res = await httpClient.patch<{ data: PlatformEmailConfigPublic }>(
    "/admin/email-config",
    body,
  );
  return res.data.data;
}

export interface TenantFeatureOverrideRow {
  overrideId: string;
  featureKey: string;
  value: unknown;
  isUnlimited: boolean;
  reason: string;
  approvedById: string;
  startsAt: string;
  endsAt: string | null;
  revokedAt: string | null;
}

export interface TenantEntitlementsSnapshot {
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
  quotas: {
    outlets: { used: number; limit: number | null };
    staff: { used: number; limit: number | null };
  };
  features: Record<string, { enabled: boolean; reason?: string }>;
  overrides?: TenantFeatureOverrideRow[];
}

export async function assignPlatformSubscription(body: {
  tenantId: string;
  planVersionId: string;
  billingInterval?: "monthly" | "yearly";
  startTrial?: boolean;
  reason: string;
}) {
  const res = await httpClient.post<{ data: unknown }>(
    "/platform/subscriptions/assign",
    body,
  );
  return res.data.data;
}

export async function fetchPlatformTenantEntitlements(
  tenantId: string,
): Promise<TenantEntitlementsSnapshot> {
  const res = await httpClient.get<{ data: TenantEntitlementsSnapshot }>(
    `/platform/tenants/${encodeURIComponent(tenantId)}/entitlements`,
  );
  return res.data.data;
}

export async function grantPlatformTenantOverride(
  tenantId: string,
  body: {
    featureKey: string;
    value?: boolean | number | string | null;
    isUnlimited?: boolean;
    reason: string;
    endsAt?: string | null;
  },
) {
  const res = await httpClient.post<{ data: TenantFeatureOverrideRow }>(
    `/platform/tenants/${encodeURIComponent(tenantId)}/overrides`,
    body,
  );
  return res.data.data;
}

export async function revokePlatformTenantOverride(
  tenantId: string,
  overrideId: string,
) {
  const res = await httpClient.post<{ data: { overrideId: string; revokedAt: string | null } }>(
    `/platform/tenants/${encodeURIComponent(tenantId)}/overrides/${encodeURIComponent(overrideId)}/revoke`,
  );
  return res.data.data;
}

export async function fetchMyEntitlements(): Promise<TenantEntitlementsSnapshot> {
  const res = await httpClient.get<{ data: TenantEntitlementsSnapshot }>(
    "/subscription/entitlements",
  );
  return res.data.data;
}

export async function fetchMySubscriptionUsage() {
  const res = await httpClient.get<{
    data: {
      subscriptionId: string;
      status: string;
      planCode: string;
      planName: string;
      periodEnd: string;
      quotas: TenantEntitlementsSnapshot["quotas"];
      auditWindowDays: number;
    };
  }>("/subscription/usage");
  return res.data.data;
}
