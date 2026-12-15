/**
 * BREZZA-BUSINESS-LOGIC-FINAL-001
 * Platform Admin Lifecycle & Tenant Effective-Access API Client
 */

import { httpClient } from "@/lib/api/http-client";

export type LifecycleState =
  | "ACTIVE"
  | "RESTRICTED"
  | "SUSPENDED"
  | "BLOCKED"
  | "ARCHIVED";

export type SuspensionReason =
  | "NONPAYMENT"
  | "SECURITY_INCIDENT"
  | "SUSPECTED_FRAUD"
  | "MERCHANT_CLOSURE"
  | "POLICY_VIOLATION"
  | "LEGAL_RESTRICTION"
  | "MAINTENANCE"
  | "BRANCH_CLOSURE";

export interface EffectiveAccessClientSnapshot {
  tenantSlug: string;
  tenantState: LifecycleState;
  outletState: LifecycleState;
  membershipState: LifecycleState;
  subscriptionStatus: string;
  canWritePos: boolean;
  blockingGate: string;
  publicReasonCode:
    | "NONE"
    | "ACCOUNT_SUSPENDED"
    | "BRANCH_SUSPENDED"
    | "SUBSCRIPTION_EXPIRED"
    | "FEATURE_RESTRICTED"
    | "PAYMENT_PROVIDER_UNAVAILABLE"
    | "SECURITY_REVIEW_REQUIRED"
    | "ACCOUNT_ARCHIVED"
    | "MEMBERSHIP_RESTRICTED";
  publicMessage: string;
  allowedOperations: string[];
  canRenewSubscription: boolean;
  canContactSupport: boolean;
}

export interface LifecycleObligations {
  openOrders: number;
  activeKitchenTickets: number;
  openCashRegisters: number;
  pendingPayments: number;
  pendingRefunds: number;
  inTransitTransfers: number;
  activeSessions: number;
}

export interface TenantLifecycleSnapshot {
  tenant: {
    slug: string;
    name: string;
    dbStatus: string;
    lifecycleState: LifecycleState;
    scheduledSuspension: {
      targetState: "RESTRICTED" | "SUSPENDED";
      reason: SuspensionReason;
      scheduledFor: string;
    } | null;
  };
  obligations: LifecycleObligations;
  outlets: Array<{
    slug: string;
    name: string;
    lifecycleState: LifecycleState;
    effectivePosAccess: boolean;
    blockingGate: string;
  }>;
  administrators: Array<{
    slug: string;
    name: string;
    email: string | null;
    role: string;
    accountStatus: string;
    membershipState: LifecycleState;
  }>;
}

export async function getTenantEffectiveAccess(
  outletId?: string,
  signal?: AbortSignal,
): Promise<EffectiveAccessClientSnapshot> {
  const res = await httpClient.get<{ data: EffectiveAccessClientSnapshot }>(
    "/tenant/effective-access",
    { params: outletId ? { outletId } : undefined, signal },
  );
  return res.data.data;
}

export async function getAdminCafeLifecycle(
  slug: string,
  signal?: AbortSignal,
): Promise<TenantLifecycleSnapshot> {
  const res = await httpClient.get<{ data: TenantLifecycleSnapshot }>(
    `/admin/cafes/${encodeURIComponent(slug)}/lifecycle`,
    { signal },
  );
  return res.data.data;
}

export async function previewAdminLifecycleImpact(
  slug: string,
  payload: {
    targetType: "TENANT" | "OUTLET" | "USER" | "MEMBERSHIP";
    targetSlug?: string;
    targetState: LifecycleState;
  },
) {
  const res = await httpClient.post(
    `/admin/cafes/${encodeURIComponent(slug)}/lifecycle/impact-preview`,
    payload,
  );
  return res.data.data as {
    obligations: LifecycleObligations;
    lastAdminGuardTriggered: boolean;
    warnings: string[];
  };
}

export async function transitionAdminCafeLifecycle(
  slug: string,
  payload: {
    targetState: LifecycleState;
    reason?: SuspensionReason | null;
    internalNote?: string;
    approvalRef?: string;
    windDownAllowed?: boolean;
  },
) {
  const res = await httpClient.post(
    `/admin/cafes/${encodeURIComponent(slug)}/lifecycle/transition`,
    payload,
  );
  return res.data.data;
}

export async function transitionAdminOutletLifecycle(
  slug: string,
  outletSlug: string,
  payload: {
    targetState: LifecycleState;
    reason?: SuspensionReason | null;
    internalNote?: string;
  },
) {
  const res = await httpClient.post(
    `/admin/cafes/${encodeURIComponent(slug)}/lifecycle/outlets/${encodeURIComponent(outletSlug)}`,
    payload,
  );
  return res.data.data;
}

export async function transitionAdminUserLifecycle(
  slug: string,
  userSlug: string,
  payload: {
    scope: "USER" | "MEMBERSHIP";
    targetState: LifecycleState;
    reason?: SuspensionReason | null;
    internalNote?: string;
    recoveryApprovalRef?: string;
  },
) {
  const res = await httpClient.post(
    `/admin/cafes/${encodeURIComponent(slug)}/lifecycle/users/${encodeURIComponent(userSlug)}`,
    payload,
  );
  return res.data.data;
}
