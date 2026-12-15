import { httpClient } from "@/lib/api/http-client";

export interface AuditCheckpoint {
  label: string;
  count: number;
  firstId: string;
  lastId: string;
  tailHash: string;
}

export interface AuditVerifyResult {
  valid: boolean;
  checkedCount: number;
  verifiedThroughSlug: string | null;
  firstBrokenSlug: string | null;
  latestHash: string | null;
  firstAuditId: string | null;
  lastAuditId: string | null;
  verifiedAt: string;
  checkpoints: AuditCheckpoint[];
}

export interface AuditEventItem {
  slug: string;
  auditId: string;
  action: string;
  entity: string;
  entityId: string | null;
  userId: string | null;
  role: string | null;
  severity: "info" | "notice" | "warning" | "critical";
  reason: string | null;
  hash: string;
  prevHash: string | null;
  createdAt: string;
}

export interface AuditAlertItem {
  slug: string;
  ruleKey: string;
  severity: "info" | "notice" | "warning" | "critical";
  status: "open" | "acknowledged" | "dismissed";
  title: string;
  summary: string;
  note: string | null;
  createdAt: string;
  acknowledgedAt: string | null;
}

export interface TenantSupportGrant {
  grantId: string;
  tenantId: string;
  actorId: string;
  scope: "read_only" | "diagnostics";
  reason: string;
  ticketRef: string | null;
  expiresAt: string;
  revokedAt: string | null;
  revokedById: string | null;
  createdAt: string;
}

export async function verifyAuditChain(): Promise<AuditVerifyResult> {
  const res = await httpClient.get<{ success: boolean; data: AuditVerifyResult }>(
    "/audit/verify",
  );
  return res.data.data;
}

export async function fetchAuditEvents(
  params?: {
    limit?: number;
    severity?: string;
    action?: string;
    q?: string;
  },
  signal?: AbortSignal,
) {
  const res = await httpClient.get<{
    success: boolean;
    data: { items?: AuditEventItem[]; total?: number } | AuditEventItem[];
  }>("/audit/events", { params, signal });
  const raw = res.data.data;
  if (Array.isArray(raw)) {
    return raw;
  }
  return raw.items ?? [];
}

export async function fetchAuditAlerts(
  params?: { status?: string },
  signal?: AbortSignal,
) {
  const res = await httpClient.get<{
    success: boolean;
    data: { items?: AuditAlertItem[] } | AuditAlertItem[];
  }>("/audit/alerts", { params, signal });
  const raw = res.data.data;
  if (Array.isArray(raw)) {
    return raw;
  }
  return raw.items ?? [];
}

export async function updateAuditAlertStatus(
  slug: string,
  status: "acknowledged" | "dismissed",
  note?: string,
) {
  const res = await httpClient.patch<{ success: boolean; data: AuditAlertItem }>(
    `/audit/alerts/${slug}`,
    { status, note },
  );
  return res.data.data;
}

export async function exportAuditCsv(payload: {
  severity?: string;
  action?: string;
}) {
  const res = await httpClient.post<Blob>("/audit/exports", payload, {
    responseType: "blob",
  });
  return res.data;
}

export async function fetchTenantSupportGrants(): Promise<TenantSupportGrant[]> {
  const res = await httpClient.get<{
    success: boolean;
    data: TenantSupportGrant[];
  }>("/subscription/support-grants");
  return res.data.data;
}

export async function createTenantSupportGrant(payload: {
  scope: "read_only" | "diagnostics";
  reason: string;
  ticketRef?: string;
  durationMinutes: number;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: {
      grantId: string;
      tenantId: string;
      actorId: string;
      scope: string;
      expiresAt: string;
    };
  }>("/subscription/support-grants", payload);
  return res.data.data;
}

export async function revokeTenantSupportGrant(grantId: string) {
  const res = await httpClient.post<{
    success: boolean;
    data: { grantId: string; revokedAt: string | null };
  }>(`/subscription/support-grants/${grantId}/revoke`);
  return res.data.data;
}
